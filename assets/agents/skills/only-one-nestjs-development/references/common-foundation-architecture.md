# Common & Foundation Components (`cii-tms-be/src/`)

> **Mục đích**: Một bản đồ duy nhất liệt kê các thành phần chung đã xây sẵn ở cấp `src/`. Agent phải kiểm tra file này trước khi viết decorator, exception, guard, filter, interceptor, pipe hoặc tiện ích mới.
> **Quy tắc sửa đổi**: Được sửa/mở rộng tại đúng chỗ khi yêu cầu hệ thống cần (giữ tương thích ngược, cấm copy-paste vào `src/modules/<feature>/`).
> **Phạm vi loại trừ**: `src/migrations/` không thuộc common catalog. Các module hạ tầng/chia sẻ thuộc `composition-shared-architecture.md` (`src/shared/`).

## Catalog nhanh theo thư mục

| Thư mục (`src/`) | Thành phần chính đã có | Khi nào sử dụng / mở rộng |
| :--- | :--- | :--- |
| `common/` | `base/` (`BaseController`, `BaseService`), `dto/` (`AbstractDto`, `BasePaginationRequestDto`, `IPayloadDto`, `DeleteManyRequestDto`), `entities/` (`AbstractEntity`), `enums/` (`file`, `http`, `mime-type`, `sort-order`), `interfaces/` (`IBaseController`, `IBaseService`), `pagination/` (`createPaginationConfig`), `pipes/` (`validate-date.pipe.ts`), `transformers/` (`numeric.ts`) | Mọi module nghiệp vụ kế thừa base class, DTO phân trang/audit, pipe và transformer chung. |
| `decorators/` | `access/` (`@Access`), `field/` (`@StringField`, `@EmailField`, `@PasswordField`, `@PhoneFieldOptional`, `@EnumField`, `@BooleanField`), `http/` (`@Get`, `@Post`, `@Put`, `@Delete`, `@User`, `@UUIDParam`), `swagger/` (`base-response`, `file`, `property`), `transform/`, `validation/` (`@IsUndefinable`, `is-equal-field`, `not-equal-field`) | Luôn ưu tiên import từ `@/decorators` thay vì `@nestjs/common` hoặc viết decorator lặp. |
| `constant/` | `access.ts` (`ALL_ROLES`, `CONTROLLER_ACCESS`), `config.ts`, `error-code.ts` (`AppError`, `IAppError`), `permission.ts` (`UserRoleEnum`), `schedule.ts` | Khai báo hằng số toàn hệ thống, phân quyền truy cập và chuẩn mã lỗi `IAppError`. |
| `exceptions/` | `app.exception.ts` (`AppException`), `custom-error.exception.ts`, `file-not-image.exception.ts` | Throw lỗi nghiệp vụ thống nhất trong Service thay vì exception mặc định với chuỗi cứng. |
| `filters/` | `all-exception.filter.ts`, `http-exception.filter.ts` | Bắt và chuẩn hóa toàn bộ exception ở tầng HTTP global. |
| `guards/` | `access.guard.ts`, `auth.guard.ts`, `jwt-auth.guard.ts`, `secret.guard.ts` | Bảo vệ route theo JWT, vai trò `@Access` và khóa bí mật nội bộ. |
| `interceptors/` | `transform-response.interceptor.ts` | Tự động đóng gói phản hồi từ Controller (do đó Controller trả DTO trực tiếp). |
| `database/` | `connections/` (`ormconfig.ts`), `migration-runner/`, `credentials/`, `polyfills/`, `sql/` | Cấu hình DataSource, chạy migration tự động và polyfill TypeORM. |
| `interfaces/` | `app.interface.ts`, `swagger-config.interface.ts` | Interface toàn cục cho cấu hình ứng dụng và Swagger. |
| `types/` | `payload-types.ts`, `onnxruntime-node.d.ts` | Global type declarations và payload typing dùng chung. |

## Pipeline xử lý một HTTP Request

```mermaid
flowchart LR
    Req["HTTP Request"] --> MW["middleware (src/shared/)"]
    MW --> Guard["guards (auth / access)"]
    Guard --> Pipe["Validation / Pipes"]
    Pipe --> Ctrl["Controller (trả DTO trực tiếp)"]
    Ctrl --> Int["transform-response.interceptor.ts"]
    Int --> Res["HTTP Response"]
    Pipe -.-> Filter["filters (all / http exception)"]
    Ctrl -.-> Filter
```

## Quy tắc bắt buộc cho Agent

- ✅ **Tra cứu trước khi tạo mới**: Kiểm tra `src/common/`, `src/decorators/`, `src/constant/`, `src/exceptions/`, `src/shared/` trước khi tạo helper/decorator/exception mới.
- ✅ **Đúng tầng khi mở rộng**: Cần thêm field decorator → thêm vào `src/decorators/field/`; cần mã lỗi toàn cục → `src/constant/error-code.ts`; cần lỗi riêng 1 feature → `src/modules/<feature>/constants/errors/`.
- ❌ **Không tự bọc response ở Controller**: `transform-response.interceptor.ts` đã xử lý tập trung — Controller luôn trả thẳng DTO / `boolean` / `Paginated<D>`.
- ❌ **Không bỏ qua `@Access` và `@/decorators`**: Chỉ dùng decorator mặc định `@nestjs/common` khi `src/decorators/` chưa có wrapper tương ứng.
