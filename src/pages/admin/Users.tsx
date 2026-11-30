import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  FaCheckCircle,
  FaEdit,
  FaExclamationTriangle,
  FaEye,
  FaIdCard,
  FaPhoneAlt,
  FaRedo,
  FaSearch,
  FaUserPlus,
  FaUsers,
} from "react-icons/fa";
import toast from "react-hot-toast";

import {
  DataTable,
  type DataTableColumn,
} from "@/components/ui/admin/AdminUi";
import Section from "@/components/ui/common/Section";
import FormField from "@/components/ui/common/FormField";
import PageTitle from "@/components/ui/common/PageTitle";
import Pagination from "@/components/ui/common/Pagination";
import UserDetailModal, {
  getRoleMeta,
  getVerifiedStatusMeta,
} from "@/components/admin/UserDetailModal";
import UserFormModal from "@/components/admin/UserFormModal";
import { formatDateTime } from "@/helpers/dateHelper";
import { getAllUsersPage, upgradeToRescuerAccept } from "@/services/user";
import type {
  RoleInTeam,
  UserFilterRequest,
  UserListResponse,
  VerifiedStatus,
} from "@/types/user";
import Button from "@/components/ui/common/Button";
import Tag from "@/components/ui/common/Tag";

interface UserTableRow extends UserListResponse {
  key: string;
}

export default function Users() {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  // Filters state matching UserFilterRequest
  const [filter, setFilter] = useState<UserFilterRequest>({
    keyword: "",
    role: undefined,
    currentRoleInTeam: undefined,
    verifiedStatus: undefined,
    isValidated: undefined,
  });

  // State for detail modal and form modal
  const [selectedUser, setSelectedUser] = useState<UserListResponse | null>(null);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [userToEdit, setUserToEdit] = useState<UserListResponse | null>(null);

  // Query users from API
  const {
    data: pageData,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["admin-users", filter, page, size],
    queryFn: () => getAllUsersPage(filter, page, size),
  });

  const content = pageData?.content ?? [];
  const totalElements = pageData?.totalElements ?? 0;
  const totalPages = pageData?.totalPages ?? 1;

  const rows: UserTableRow[] = content.map((u) => ({
    ...u,
    key: u.id,
  }));

  const handleResetFilter = () => {
    setFilter({
      keyword: "",
      role: undefined,
      currentRoleInTeam: undefined,
      verifiedStatus: undefined,
      isValidated: undefined,
    });
    setPage(0);
  };

  const handleQuickApprove = async (user: UserListResponse) => {
    try {
      setApprovingId(user.id);
      await upgradeToRescuerAccept(user.id);
      toast.success(`Đã duyệt cứu hộ viên cho ${user.fullName || user.phone}!`);
      refetch();
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message || "Có lỗi xảy ra khi duyệt cứu hộ viên!"
      );
    } finally {
      setApprovingId(null);
    }
  };

  // DataTable columns (BỎ CỘT EMAIL THEO YÊU CẦU)
  const columns: DataTableColumn<UserTableRow>[] = [
    {
      key: "user",
      title: "Người dùng",
      render: (record) => {
        const initials = record.fullName
          ? record.fullName
              .split(" ")
              .slice(-2)
              .map((w) => w[0])
              .join("")
              .toUpperCase()
          : "U";

        return (
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-cyan-700 text-xs font-bold text-white shadow-sm">
              {record.avatarUrl ? (
                <img
                  src={record.avatarUrl}
                  alt={record.fullName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>{initials}</span>
              )}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-slate-900">
                  {record.fullName || "Chưa cập nhật tên"}
                </span>
              </div>
              <span className="font-mono text-xs text-slate-400">
                {record.code || "Chưa có mã"}
              </span>
            </div>
          </div>
        );
      },
    },
    {
      key: "phone",
      title: "Số điện thoại",
      render: (record) => (
        <a
          href={`tel:${record.phone}`}
          className="inline-flex items-center gap-1.5 font-mono text-sm font-medium text-cyan-700 hover:underline"
        >
          <FaPhoneAlt size={11} className="text-cyan-600" />
          <span>{record.phone}</span>
        </a>
      ),
    },
    {
      key: "cccd",
      title: "Số CCCD",
      render: (record) => (
        <div className="flex items-center gap-1.5">
          <FaIdCard size={13} className="text-slate-400" />
          <span className="font-mono text-sm text-slate-700">
            {record.cccdNumber || "-"}
          </span>
        </div>
      ),
    },
    {
      key: "role",
      title: "Vai trò / Đội",
      render: (record) => {
        const meta = getRoleMeta(record.currentRoleInTeam, record.role);
        return (
          <div className="flex flex-col gap-1 items-start">
            <Tag tone={meta.tone}>{meta.label}</Tag>
            {record.teamName && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                <FaUsers size={10} className="text-slate-400" />
                <span className="max-w-[130px] truncate">{record.teamName}</span>
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: "verifiedStatus",
      title: "Xác minh CCCD",
      render: (record) => {
        const meta = getVerifiedStatusMeta(record.verifiedStatus);
        return <Tag tone={meta.tone}>{meta.label}</Tag>;
      },
    },
    {
      key: "status",
      title: "Trạng thái",
      render: (record) => {
        if (record.isDeleted) {
          return <Tag tone="danger">Đã xóa</Tag>;
        }
        if (record.isValidated) {
          return <Tag tone="success">Hoạt động</Tag>;
        }
        return <Tag tone="default">Chưa kích hoạt</Tag>;
      },
    },
    {
      key: "createdAt",
      title: "Ngày đăng ký",
      render: (record) => (
        <span className="text-xs text-slate-500">
          {formatDateTime(record.createdAt)}
        </span>
      ),
    },
    {
      key: "actions",
      title: "Hành động",
      className: "text-right",
      render: (record) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="text-primary hover:bg-slate-100 hover:text-primary/80"
            icon={<FaEye size={14} />}
            onClick={() => setSelectedUser(record)}
            title="Xem chi tiết"
            aria-label="Xem chi tiết"
          />
          <Button
            variant="ghost"
            size="icon"
            className="text-amber-600 hover:bg-amber-50 hover:text-amber-700"
            icon={<FaEdit size={14} />}
            onClick={() => {
              setUserToEdit(record);
              setIsFormOpen(true);
            }}
            title="Sửa"
            aria-label="Sửa"
          />
          {record.verifiedStatus === "PENDING" && (
            <Button
              variant="ghost"
              size="icon"
              className="text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700"
              icon={
                approvingId === record.id ? (
                  <FaRedo className="animate-spin" size={13} />
                ) : (
                  <FaCheckCircle size={14} />
                )
              }
              disabled={approvingId === record.id}
              onClick={() => handleQuickApprove(record)}
              title={approvingId === record.id ? "Đang duyệt..." : "Duyệt"}
              aria-label={approvingId === record.id ? "Đang duyệt..." : "Duyệt"}
            />
          )}
        </div>
      ),
    },
  ];

  const hasFilterActive = Boolean(
    filter.keyword ||
      filter.role ||
      filter.currentRoleInTeam ||
      filter.verifiedStatus ||
      filter.isValidated !== undefined
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Page Header */}
      <PageTitle
        title="Quản lý Người Dùng"
        subtitle="Danh sách Người dân, Cứu hộ viên, Đội trưởng và Điều phối viên trên hệ thống."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              icon={<FaRedo className={isFetching ? "animate-spin" : ""} size={12} />}
              onClick={() => refetch()}
            >
              Làm mới
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={<FaUserPlus size={13} />}
              onClick={() => {
                setUserToEdit(null);
                setIsFormOpen(true);
              }}
            >
              Thêm người dùng
            </Button>
          </>
        }
      />

      {/* Filters Card */}
      <Section>
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {/* Filter: keyword search */}
            <FormField
              label="Tìm kiếm từ khóa"
              labelClassName="text-xs font-semibold text-slate-600"
              fieldSize="sm"
              icon={<FaSearch size={12} />}
              type="text"
              placeholder="Mã người dùng, họ tên, SĐT, số CCCD..."
              value={filter.keyword || ""}
              onChange={(e) => {
                setFilter((prev) => ({ ...prev, keyword: e.target.value }));
                setPage(0);
              }}
              className="text-slate-700 focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
            />

            {/* Filter: role & currentRoleInTeam */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Vai trò
              </label>
              <FormField as="select"
                value={filter.role === "CITIZEN" ? "CITIZEN" : (filter.currentRoleInTeam || "")}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "CITIZEN") {
                    setFilter((prev) => ({
                      ...prev,
                      role: "CITIZEN",
                      currentRoleInTeam: undefined,
                    }));
                  } else if (val) {
                    setFilter((prev) => ({
                      ...prev,
                      role: undefined,
                      currentRoleInTeam: val as RoleInTeam,
                    }));
                  } else {
                    setFilter((prev) => ({
                      ...prev,
                      role: undefined,
                      currentRoleInTeam: undefined,
                    }));
                  }
                  setPage(0);
                }}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
              >
                <option value="">Tất cả vai trò</option>
                <option value="CITIZEN">Người dân (CITIZEN)</option>
                <option value="RESCUER">Cứu hộ viên (RESCUER)</option>
                <option value="LEADER">Đội trưởng (LEADER)</option>
                <option value="COORDINATOR">Điều phối viên (COORDINATOR)</option>
                <option value="ADMIN">Quản trị viên (ADMIN)</option>
              </FormField>
            </div>

            {/* Filter: verifiedStatus */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Xác minh CCCD
              </label>
              <FormField as="select"
                value={filter.verifiedStatus || ""}
                onChange={(e) => {
                  const val = (e.target.value as VerifiedStatus) || undefined;
                  setFilter((prev) => ({ ...prev, verifiedStatus: val }));
                  setPage(0);
                }}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
              >
                <option value="">Tất cả trạng thái xác minh</option>
                <option value="PENDING">Chờ xác minh</option>
                <option value="VERIFIED">Đã xác minh</option>
                <option value="REJECTED">Bị từ chối</option>
              </FormField>
            </div>

            {/* Filter: isValidated */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Trạng thái tài khoản
              </label>
              <FormField as="select"
                value={
                  filter.isValidated === undefined
                    ? ""
                    : filter.isValidated
                    ? "true"
                    : "false"
                }
                onChange={(e) => {
                  const val = e.target.value;
                  setFilter((prev) => ({
                    ...prev,
                    isValidated: val === "" ? undefined : val === "true",
                  }));
                  setPage(0);
                }}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
              >
                <option value="">Tất cả trạng thái tài khoản</option>
                <option value="true">Đã kích hoạt OTP</option>
                <option value="false">Chưa kích hoạt OTP</option>
              </FormField>
            </div>
          </div>

          {hasFilterActive && (
            <div className="flex justify-end">
              <Button
                variant="unstyled"
                type="button"
                onClick={handleResetFilter}
                className="text-xs font-medium text-rose-600 hover:underline"
              >
                Đặt lại bộ lọc
              </Button>
            </div>
          )}
        </div>
      </Section>

      {/* Main Table Card */}
      <Section padding="none" className="overflow-hidden">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center px-5 py-16 text-slate-400">
            <FaRedo className="animate-spin text-2xl text-cyan-700" />
            <p className="mt-3 text-sm">Đang tải danh sách người dùng...</p>
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <FaExclamationTriangle className="text-3xl text-rose-500" />
            <h3 className="mt-3 text-base font-semibold text-slate-800">
              Lỗi khi tải dữ liệu người dùng
            </h3>
            <p className="mt-1 text-sm text-slate-500 max-w-sm">
              {error instanceof Error
                ? error.message
                : "Vui lòng kiểm tra kết nối mạng hoặc thử lại."}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => refetch()}
            >
              Thử lại
            </Button>
          </div>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <FaUsers className="text-3xl text-slate-300" />
            <h3 className="mt-3 text-base font-semibold text-slate-700">
              Không có người dùng nào
            </h3>
            <p className="mt-1 text-sm text-slate-400 max-w-sm">
              Không tìm thấy bản ghi nào khớp với điều kiện lọc hiện tại.
            </p>
            {hasFilterActive && (
              <Button variant="unstyled"
                type="button"
                onClick={handleResetFilter}
                className="mt-3 text-xs font-semibold text-cyan-700 hover:underline"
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
              itemLabel="người dùng"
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

      {/* Modal: Xem chi tiết thông tin người dùng */}
      <UserDetailModal
        open={Boolean(selectedUser)}
        user={selectedUser}
        onClose={() => setSelectedUser(null)}
        onSuccess={() => refetch()}
        onEdit={(u) => {
          setSelectedUser(null);
          setUserToEdit(u);
          setIsFormOpen(true);
        }}
      />

      {/* Modal: Tạo mới / Chỉnh sửa người dùng */}
      <UserFormModal
        open={isFormOpen}
        user={userToEdit}
        onClose={() => {
          setIsFormOpen(false);
          setUserToEdit(null);
        }}
        onSuccess={() => refetch()}
      />
    </div>
  );
}
