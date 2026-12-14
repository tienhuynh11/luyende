/** Lỗi nghiệp vụ được phép hiển thị cho người dùng. Mọi lỗi khác chỉ trả về thông báo chung để không lộ chi tiết máy chủ. */
export class UserError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = 'UserError';
    this.status = status;
  }
}
