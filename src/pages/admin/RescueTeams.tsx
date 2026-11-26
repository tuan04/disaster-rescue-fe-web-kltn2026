import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  FaCheckCircle,
  FaEdit,
  FaEye,
  FaFilter,
  FaHandsHelping,
  FaPhoneAlt,
  FaPlus,
  FaRedo,
  FaSearch,
  FaTruck,
  FaUser,
} from "react-icons/fa";

import {
  AdminButton,
  AdminCard,
  DataTable,
  type DataTableColumn,
} from "@/components/ui/admin/AdminUi";
import CreateRescueTeamModal from "@/components/admin/CreateRescueTeamModal";
import EditRescueTeamModal from "@/components/admin/EditRescueTeamModal";
import RescueTeamDetailModal from "@/components/admin/RescueTeamDetailModal";
import {
  approveTeam,
  getActiveCampaigns,
  getTeamById,
  getTeams,
} from "@/services/campaignTeam";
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

  // Modals state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [editTeam, setEditTeam] = useState<TeamResponse | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);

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

  const content = Array.isArray(pageData?.content) ? pageData.content : [];
  const totalElements = pageData?.totalElements ?? content.length;
  const totalPages = pageData?.totalPages ?? 1;

  const rows: TeamTableRow[] = useMemo(
    () => content.map((team) => ({ ...team, key: team.id })),
    [content],
  );

  const isFilterActive = Boolean(
    keyword.trim() || campaignId || approvalStatus !== "ALL" || status !== "ALL",
  );

  const handleResetFilter = () => {
    setKeyword("");
    setCampaignId("");
    setApprovalStatus("ALL");
    setStatus("ALL");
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
      title: "Đội cứu hộ & Chiến dịch",
      render: (record) => (
        <div>
          <span className="font-semibold text-text block text-sm">
            {record.teamName}
          </span>
          <span className="mt-1 block font-mono text-xs text-slate-500 select-all">
            {record.code || "Chưa có mã"}
          </span>
          <span className="text-xs text-sky-700 bg-sky-50 px-2 py-0.5 rounded font-medium inline-block mt-1">
            {record.campaignName || "Chưa gắn chiến dịch"}
          </span>
        </div>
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
              <span
                key={v}
                className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
              >
                <FaTruck className="text-secondary text-[10px]" />
                {getVehicleLabel(v)}
              </span>
            ))}
          </div>
        );
      },
    },
    {
      key: "actions",
      title: "Thao tác",
      render: (record) => (
        <div className="flex items-center gap-2">
          <AdminButton
            variant="link"
            size="sm"
            icon={<FaEye size={13} />}
            onClick={() => {
              setSelectedTeamId(record.id);
              setDetailModalOpen(true);
            }}
          >
            Xem
          </AdminButton>

          <AdminButton
            variant="link"
            size="sm"
            icon={<FaEdit size={12} />}
            onClick={() => handleOpenEdit(record.id)}
          >
            Sửa
          </AdminButton>

          <AdminButton
            variant="link"
            size="sm"
            className="text-success hover:text-success/80"
            icon={<FaCheckCircle size={12} />}
            onClick={() => quickApproveMutation.mutate(record.id)}
            disabled={quickApproveMutation.isPending}
          >
            Duyệt
          </AdminButton>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-title font-bold text-text flex items-center gap-2.5">
            <FaHandsHelping className="text-secondary" />
            <span>Quản lý đội cứu hộ (Rescue Team Management)</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Theo dõi danh sách các đội cứu trợ, điều phối phương tiện và phê duyệt yêu cầu thành lập đội.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <AdminButton
            variant="outline"
            size="sm"
            icon={<FaRedo className={isFetching ? "animate-spin" : ""} />}
            onClick={() => refetch()}
            disabled={isFetching}
          >
            Làm mới
          </AdminButton>

          <AdminButton
            variant="primary"
            size="sm"
            icon={<FaPlus size={12} />}
            onClick={() => setCreateModalOpen(true)}
          >
            Tạo đội cứu hộ
          </AdminButton>
        </div>
      </div>

      {/* Filter Card */}
      <AdminCard>
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-sm font-semibold text-text flex items-center gap-2">
              <FaFilter className="text-secondary" />
              <span>Bộ lọc danh sách đội cứu hộ</span>
            </span>

            {isFilterActive && (
              <button
                type="button"
                onClick={handleResetFilter}
                className="text-xs font-medium text-danger hover:underline"
              >
                Đặt lại bộ lọc
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            {/* Keyword Search */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Tìm kiếm từ khóa
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Mã đội, tên đội, đội trưởng, SĐT..."
                  value={keyword}
                  onChange={(e) => {
                    setKeyword(e.target.value);
                    setPage(0);
                  }}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white pl-8 pr-3 text-sm text-text outline-none transition-colors focus:border-secondary focus:ring-1 focus:ring-secondary"
                />
                <FaSearch className="absolute left-2.5 top-2.5 text-xs text-slate-400" />
              </div>
            </div>

            {/* Campaign Filter */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Chiến dịch cứu trợ
              </label>
              <select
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
              </select>
            </div>

            {/* Approval Status Filter */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Trạng thái phê duyệt
              </label>
              <select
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
              </select>
            </div>

            {/* Operational Status Filter */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Trạng thái hoạt động
              </label>
              <select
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
              </select>
            </div>
          </div>
        </div>
      </AdminCard>

      {/* Main Data Table */}
      <AdminCard>
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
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
              <button
                type="button"
                onClick={handleResetFilter}
                className="mt-3 text-xs font-semibold text-secondary hover:underline"
              >
                Xóa bộ lọc
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <DataTable columns={columns} rows={rows} />

            {/* Pagination Controls */}
            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>Số dòng mỗi trang:</span>
                <select
                  value={size}
                  onChange={(e) => {
                    setSize(Number(e.target.value));
                    setPage(0);
                  }}
                  className="h-8 rounded border border-slate-200 bg-white px-2 text-xs text-text outline-none"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
                <span className="ml-2">
                  Hiển thị {rows.length > 0 ? page * size + 1 : 0} -{" "}
                  {Math.min((page + 1) * size, totalElements)} trên {totalElements} đội
                </span>
              </div>

              <div className="flex items-center gap-2">
                <AdminButton
                  variant="outline"
                  size="sm"
                  disabled={page === 0 || isLoading}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  Trang trước
                </AdminButton>
                <span className="text-xs font-medium text-text px-2">
                  Trang {page + 1} / {totalPages || 1}
                </span>
                <AdminButton
                  variant="outline"
                  size="sm"
                  disabled={page + 1 >= totalPages || isLoading}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Trang sau
                </AdminButton>
              </div>
            </div>
          </div>
        )}
      </AdminCard>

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
        onEdit={(team) => {
          setEditTeam(team);
          setEditModalOpen(true);
        }}
      />

      <EditRescueTeamModal
        open={editModalOpen}
        onClose={() => {
          setEditModalOpen(false);
          setEditTeam(null);
        }}
        team={editTeam}
      />
    </div>
  );
}
