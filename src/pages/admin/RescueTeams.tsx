import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  FaCheckCircle,
  FaEdit,
  FaEye,
  FaHandHoldingHeart,
  FaHandsHelping,
  FaPhoneAlt,
  FaPlus,
  FaRedo,
  FaSearch,
  FaTruck,
  FaUser,
} from "react-icons/fa";

import {
  DataTable,
  type DataTableColumn,
} from "@/components/ui/admin/AdminUi";
import Section from "@/components/ui/common/Section";
import AppImage from "@/components/ui/common/AppImage";
import FormField from "@/components/ui/common/FormField";
import PageTitle from "@/components/ui/common/PageTitle";
import Pagination from "@/components/ui/common/Pagination";
import AllocateInventoryModal from "@/components/admin/AllocateInventoryModal";
import CreateRescueTeamModal from "@/components/admin/CreateRescueTeamModal";
import EditRescueTeamModal from "@/components/admin/EditRescueTeamModal";
import RescueTeamDetailModal from "@/components/admin/RescueTeamDetailModal";
import {
  approveTeam,
  getActiveCampaigns,
  getActiveTeamLocations,
  getTeamById,
  getTeams,
} from "@/services/campaignTeam";
import {
  isCoordinatesInZones,
  useCoordinatorZones,
  type ScopeFilter,
} from "@/hooks/useCoordinatorZones";
import {
  COMMON_RESCUE_VEHICLES,
  teamApprovalStatusMeta,
  teamStatusMeta,
  type TeamApprovalStatus,
  type TeamFilterParams,
  type TeamResponse,
  type TeamStatus,
  type TeamSummaryResponse,
} from "@/types/rescueTeam";
import Button from "@/components/ui/common/Button";
import Tag from "@/components/ui/common/Tag";

interface TeamTableRow extends TeamSummaryResponse {
  key: string;
}

export default function RescueTeams() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  // Filters state
  const [keyword, setKeyword] = useState("");
  const [campaignId, setCampaignId] = useState("");
  const [approvalStatus, setApprovalStatus] = useState<TeamApprovalStatus | "ALL">("ALL");
  const [status, setStatus] = useState<TeamStatus | "ALL">("ALL");
  const { zones, isAdmin, isCoordinator } = useCoordinatorZones();
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>("IN_SCOPE");

  // Modals state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [editTeam, setEditTeam] = useState<TeamResponse | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [allocateTeam, setAllocateTeam] = useState<TeamSummaryResponse | null>(null);

  // Fetch campaigns for filter dropdown
  const { data: campaignsData = [] } = useQuery({
    queryKey: ["active-campaigns"],
    queryFn: getActiveCampaigns,
    staleTime: 5 * 60 * 1000,
  });

  const campaigns = Array.isArray(campaignsData) ? campaignsData : [];

  const filterParams: TeamFilterParams = useMemo(() => {
    const params: TeamFilterParams = {
      page,
      size,
    };
    if (keyword.trim()) params.keyword = keyword.trim();
    if (campaignId) params.campaignId = campaignId;
    if (approvalStatus !== "ALL") params.approvalStatus = approvalStatus;
    if (status !== "ALL") params.status = status;
    return params;
  }, [page, size, keyword, campaignId, approvalStatus, status]);

  // Query teams
  const {
    data: pageData,
    isLoading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["rescue-teams", filterParams],
    queryFn: () => getTeams(filterParams),
  });

  // Query live GPS locations for coordinator scope matching
  const { data: teamLocations = [] } = useQuery({
    queryKey: ["activeTeamLocations"],
    queryFn: getActiveTeamLocations,
    enabled: isCoordinator,
    refetchInterval: 10000,
    retry: false,
  });

  const inScopeTeamIds = useMemo(() => {
    if (!isCoordinator) return new Set<string>();
    const ids = new Set<string>();
    for (const loc of teamLocations) {
      if (isCoordinatesInZones(loc.latitude, loc.longitude, zones)) {
        ids.add(loc.teamId);
      }
    }
    return ids;
  }, [isCoordinator, teamLocations, zones]);

  const canManageTeam = (teamId: string) => !isCoordinator || inScopeTeamIds.has(teamId);

  const content = Array.isArray(pageData?.content) ? pageData.content : [];
  const totalElements = pageData?.totalElements ?? content.length;
  const totalPages = pageData?.totalPages ?? 1;

  const rows: TeamTableRow[] = useMemo(
    () =>
      content
        .filter((team) => {
          if (!isCoordinator || scopeFilter === "ALL") return true;
          const inScope = inScopeTeamIds.has(team.id);
          return scopeFilter === "IN_SCOPE" ? inScope : !inScope;
        })
        .map((team) => ({ ...team, key: team.id })),
    [content, isCoordinator, scopeFilter, inScopeTeamIds],
  );

  const isFilterActive = Boolean(
    keyword.trim() ||
      campaignId ||
      approvalStatus !== "ALL" ||
      status !== "ALL" ||
      (isCoordinator && scopeFilter !== "IN_SCOPE"),
  );

  const handleResetFilter = () => {
    setKeyword("");
    setCampaignId("");
    setApprovalStatus("ALL");
    setStatus("ALL");
    setScopeFilter("IN_SCOPE");
    setPage(0);
  };

  // Quick approve mutation
  const quickApproveMutation = useMutation({
    mutationFn: (id: string) => approveTeam(id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["rescue-teams"] });
      toast.success(`Đã phê duyệt đội "${res.teamName}"!`);
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Có lỗi xảy ra khi phê duyệt đội";
      toast.error(msg);
    },
  });

  const handleOpenEdit = async (teamId: string) => {
    try {
      const teamDetail = await getTeamById(teamId);
      setEditTeam(teamDetail);
      setEditModalOpen(true);
    } catch {
      toast.error("Không thể lấy thông tin chi tiết đội để chỉnh sửa");
    }
  };

  const getVehicleLabel = (val: string) => {
    const found = COMMON_RESCUE_VEHICLES.find((v) => v.value === val);
    return found ? found.label : val;
  };

  const columns: DataTableColumn<TeamTableRow>[] = [
    {
      key: "teamName",
      title: "Đội cứu hộ",
      render: (record) => (
        <div className="flex items-center gap-3">
          <AppImage
            src={record.imageUrl}
            alt={record.teamName}
            name={record.teamName}
            variant="avatar"
            size="sm"
          />
          <div>
            <span className="font-semibold text-text block text-sm">
              {record.teamName}
            </span>
            <span className="mt-1 block text-xs text-slate-500 select-all">
              {record.code || "Chưa có mã"}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: "campaignName",
      title: "Chiến dịch",
      render: (record) =>
        record.campaignName ? (
          <span className="text-sm font-medium text-slate-700">
            {record.campaignName}
          </span>
        ) : (
          <span className="text-xs italic text-slate-400">Chưa gắn chiến dịch</span>
        ),
    },
    {
      key: "leader",
      title: "Đội trưởng phụ trách",
      render: (record) => (
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-sm font-medium text-text">
            <FaUser className="text-slate-400 text-xs" />
            <span>{record.leaderName || "Chưa cập nhật"}</span>
          </div>
          {record.leaderPhone && (
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <FaPhoneAlt className="text-secondary text-[11px]" />
              <a
                href={`tel:${record.leaderPhone}`}
                className="text-secondary hover:underline"
              >
                {record.leaderPhone}
              </a>
            </div>
          )}
        </div>
      ),
    },
    {
      key: "vehicles",
      title: "Phương tiện cứu nạn",
      render: (record) => {
        const vehicles = Array.isArray(record.vehicles) ? record.vehicles : [];
        if (vehicles.length === 0) {
          return <span className="text-xs text-slate-400 italic">Chưa đăng ký</span>;
        }
        return (
          <div className="flex flex-wrap gap-1 max-w-[220px]">
            {vehicles.map((v) => (
              <Tag key={v} tone="default" icon={<FaTruck size={10} />}>
                {getVehicleLabel(v)}
              </Tag>
            ))}
          </div>
        );
      },
    },
    {
      key: "approvalStatus",
      title: "Tình trạng duyệt",
      render: (record) => {
        const meta = record.approvalStatus
          ? teamApprovalStatusMeta[record.approvalStatus]
          : undefined;
        return meta ? (
          <Tag tone={meta.tone}>{meta.label}</Tag>
        ) : (
          <span className="text-xs text-slate-400">Chưa rõ</span>
        );
      },
    },
    {
      key: "actions",
      title: "Thao tác",
      className: "text-right",
      render: (record) => {
        const canManage = canManageTeam(record.id);
        const canAllocate =
          record.status !== "DISBANDED" &&
          (!record.approvalStatus || record.approvalStatus === "APPROVED");
        const canApprove =
          !record.approvalStatus || record.approvalStatus === "PENDING";

        return (
          <div className="flex items-center justify-end gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="text-primary hover:bg-slate-100 hover:text-primary/80"
              icon={<FaEye size={14} />}
              onClick={() => {
                setSelectedTeamId(record.id);
                setDetailModalOpen(true);
              }}
              title="Xem chi tiết"
              aria-label="Xem chi tiết"
            />

            {isAdmin && (
              <Button
                variant="ghost"
                size="icon"
                className="text-amber-600 hover:bg-amber-50 hover:text-amber-700"
                icon={<FaEdit size={14} />}
                onClick={() => handleOpenEdit(record.id)}
                title="Chỉnh sửa"
                aria-label="Chỉnh sửa"
              />
            )}

            {canManage && (
              <Button
                variant="ghost"
                size="icon"
                className="text-cyan-700 hover:bg-cyan-50 hover:text-cyan-800"
                icon={<FaHandHoldingHeart size={14} />}
                onClick={() => setAllocateTeam(record)}
                disabled={!canAllocate}
                title={
                  record.status === "DISBANDED"
                    ? "Đội đã giải tán"
                    : record.approvalStatus && record.approvalStatus !== "APPROVED"
                      ? "Chỉ cấp phát cho đội đã phê duyệt"
                      : "Cấp phát vật tư cho đội"
                }
                aria-label={
                  record.status === "DISBANDED"
                    ? "Đội đã giải tán"
                    : record.approvalStatus && record.approvalStatus !== "APPROVED"
                      ? "Chỉ cấp phát cho đội đã phê duyệt"
                      : "Cấp phát vật tư cho đội"
                }
              />
            )}

            {isAdmin && canApprove && (
              <Button
                variant="ghost"
                size="icon"
                className="text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700"
                icon={<FaCheckCircle size={14} />}
                onClick={() => quickApproveMutation.mutate(record.id)}
                disabled={quickApproveMutation.isPending}
                title="Phê duyệt"
                aria-label="Phê duyệt"
              />
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageTitle
        title="Quản lý đội cứu hộ"
        subtitle="Theo dõi danh sách các đội cứu trợ, điều phối phương tiện và phê duyệt yêu cầu thành lập đội."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              icon={<FaRedo className={isFetching ? "animate-spin" : ""} />}
              onClick={() => refetch()}
              disabled={isFetching}
            >
              Làm mới
            </Button>

            {isAdmin && (
              <Button
                variant="primary"
                size="sm"
                icon={<FaPlus size={12} />}
                onClick={() => setCreateModalOpen(true)}
              >
                Tạo đội cứu hộ
              </Button>
            )}
          </>
        }
      />

      {/* Filter Card */}
      <Section>
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            {/* Keyword Search */}
            <FormField
              label="Tìm kiếm từ khóa"
              labelClassName="text-xs font-semibold text-slate-600"
              fieldSize="sm"
              icon={<FaSearch size={12} />}
              type="text"
              placeholder="Mã đội, tên đội, đội trưởng, SĐT..."
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value);
                setPage(0);
              }}
            />

            {/* Campaign Filter */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Chiến dịch cứu trợ
              </label>
              <FormField as="select"
                value={campaignId}
                onChange={(e) => {
                  setCampaignId(e.target.value);
                  setPage(0);
                }}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-text outline-none transition-colors focus:border-secondary focus:ring-1 focus:ring-secondary"
              >
                <option value="">Tất cả chiến dịch</option>
                {campaigns.map((camp) => (
                  <option key={camp.id} value={camp.id}>
                    {camp.code ? `${camp.code} — ${camp.name}` : camp.name}
                  </option>
                ))}
              </FormField>
            </div>

            {/* Approval Status Filter */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Trạng thái phê duyệt
              </label>
              <FormField as="select"
                value={approvalStatus}
                onChange={(e) => {
                  setApprovalStatus(e.target.value as TeamApprovalStatus | "ALL");
                  setPage(0);
                }}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-text outline-none transition-colors focus:border-secondary focus:ring-1 focus:ring-secondary"
              >
                <option value="ALL">Tất cả phê duyệt</option>
                {(Object.keys(teamApprovalStatusMeta) as TeamApprovalStatus[]).map(
                  (st) => (
                    <option key={st} value={st}>
                      {teamApprovalStatusMeta[st].label}
                    </option>
                  ),
                )}
              </FormField>
            </div>

            {/* Operational Status Filter */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Trạng thái hoạt động
              </label>
              <FormField as="select"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value as TeamStatus | "ALL");
                  setPage(0);
                }}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-text outline-none transition-colors focus:border-secondary focus:ring-1 focus:ring-secondary"
              >
                <option value="ALL">Tất cả trạng thái</option>
                {(Object.keys(teamStatusMeta) as TeamStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {teamStatusMeta[st].label}
                  </option>
                ))}
              </FormField>
            </div>

            {isCoordinator && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Phạm vi điều phối (theo GPS)
                </label>
                <FormField
                  as="select"
                  value={scopeFilter}
                  onChange={(e) => {
                    setScopeFilter(e.target.value as ScopeFilter);
                    setPage(0);
                  }}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-text outline-none transition-colors focus:border-secondary focus:ring-1 focus:ring-secondary"
                >
                  <option value="ALL">Tất cả phạm vi</option>
                  <option value="IN_SCOPE">Thuộc quyền quản lý</option>
                  <option value="OUT_OF_SCOPE">Ngoài phạm vi</option>
                </FormField>
              </div>
            )}
          </div>

          {isFilterActive && (
            <div className="flex justify-end">
              <Button
                variant="unstyled"
                type="button"
                onClick={handleResetFilter}
                className="text-xs font-medium text-danger hover:underline"
              >
                Đặt lại bộ lọc
              </Button>
            </div>
          )}
        </div>
      </Section>

      {/* Main Data Table */}
      <Section padding="none" className="overflow-hidden">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
            <FaHandsHelping className="animate-pulse text-3xl text-secondary" />
            <p className="mt-3 text-sm text-slate-500">Đang tải danh sách đội cứu hộ...</p>
          </div>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <FaHandsHelping className="text-3xl text-slate-300" />
            <h3 className="mt-3 text-base font-semibold text-slate-700">
              Không tìm thấy đội cứu hộ nào
            </h3>
            <p className="mt-1 text-sm text-slate-400 max-w-sm">
              Không có bản ghi đội cứu hộ nào khớp với điều kiện lọc hiện tại.
            </p>
            {isFilterActive && (
              <Button variant="unstyled"
                type="button"
                onClick={handleResetFilter}
                className="mt-3 text-xs font-semibold text-secondary hover:underline"
              >
                Xóa bộ lọc
              </Button>
            )}
          </div>
        ) : (
          <div className="flex flex-col">
            <DataTable columns={columns} rows={rows} />

            <Pagination
              page={page}
              size={size}
              totalPages={totalPages}
              totalElements={totalElements}
              currentCount={rows.length}
              itemLabel="đội"
              loading={isLoading}
              onPageChange={setPage}
              onSizeChange={(nextSize) => {
                setSize(nextSize);
                setPage(0);
              }}
            />
          </div>
        )}
      </Section>

      {/* Modals */}
      <CreateRescueTeamModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
      />

      <RescueTeamDetailModal
        open={detailModalOpen}
        onClose={() => {
          setDetailModalOpen(false);
          setSelectedTeamId(null);
        }}
        teamId={selectedTeamId}
        canAllocateInScope={selectedTeamId ? canManageTeam(selectedTeamId) : false}
        onEdit={
          isAdmin
            ? (team) => {
                setEditTeam(team);
                setEditModalOpen(true);
              }
            : undefined
        }
      />

      <EditRescueTeamModal
        open={editModalOpen}
        onClose={() => {
          setEditModalOpen(false);
          setEditTeam(null);
        }}
        team={editTeam}
      />

      <AllocateInventoryModal
        open={Boolean(allocateTeam)}
        onClose={() => setAllocateTeam(null)}
        team={allocateTeam}
      />
    </div>
  );
}
