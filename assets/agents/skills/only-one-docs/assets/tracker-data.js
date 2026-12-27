/**
 * Trạng thái dùng chung cho checklist và test case. Đây là nguồn duy nhất, sửa ở đây rồi tải lại trang.
 * - Mã milestone, task và case không được trùng nhau. Không dùng lại mã đã xoá.
 * - task.steps theo đúng thứ tự của steps: 'todo', 'done' hoặc 'na' (không áp dụng).
 * - testStep: vị trí của bước kiểm thử trong steps, tính từ 0.
 * - case.agent và case.tester: 'todo', 'passed', 'failed' hoặc 'blocked'. case.agent nhận thêm 'na' khi chỉ người chạy được.
 * - Agent chỉ ghi case.tester khi chép đúng kết quả tester đã gửi.
 * - KHÔNG ghi mật khẩu, token hoặc dữ liệu thật của khách hàng.
 */
globalThis.TRACKER = {
    milestones: [
        { id: 'm1', name: '[[Ví dụ: Mốc 1]]', due: '[[Điền: dd/mm/yyyy]]' },
        { id: 'm2', name: '[[Ví dụ: Mốc 2]]', due: '[[Điền: dd/mm/yyyy]]' },
    ],
    steps: ['Thiết kế', 'Code', 'Kiểm thử'],
    testStep: 2,
    tasks: [
        { id: 'T-01', milestone: 'm1', name: '[[Ví dụ: Đăng nhập]]', steps: ['done', 'done', 'todo'] },
        { id: 'T-02', milestone: 'm2', name: '[[Ví dụ: Tạo đơn hàng]]', steps: ['todo', 'todo', 'todo'] },
    ],
    cases: [
        {
            id: 'T-01-01',
            task: 'T-01',
            level: 1,
            required: true,
            title: '[[Ví dụ: Đăng nhập sai mật khẩu]]',
            precondition: '[[Ví dụ: Có một tài khoản test đang hoạt động]]',
            steps: ['[[Ví dụ: Nhập đúng email và sai mật khẩu]]', '[[Ví dụ: Bấm Đăng nhập]]'],
            expected: '[[Ví dụ: Trang báo sai thông tin và không tạo phiên]]',
            agent: 'todo',
            tester: 'todo',
            evidence: '',
        },
        {
            id: 'T-01-02',
            task: 'T-01',
            level: 1,
            required: true,
            title: '[[Ví dụ: Đăng nhập đúng]]',
            precondition: '[[Ví dụ: Có một tài khoản test đang hoạt động]]',
            steps: ['[[Ví dụ: Nhập đúng email và mật khẩu]]', '[[Ví dụ: Bấm Đăng nhập]]'],
            expected: '[[Ví dụ: Trang Tổng quan mở ra và hiện tên tài khoản]]',
            agent: 'todo',
            tester: 'todo',
            evidence: '',
        },
        {
            id: 'T-02-01',
            task: 'T-02',
            level: 2,
            required: true,
            title: '[[Ví dụ: Tổng tiền của đơn có hai món]]',
            precondition: '[[Ví dụ: Kho có hai món giá 100.000 và 200.000 đồng]]',
            steps: ['[[Ví dụ: Mở màn Tạo đơn]]', '[[Ví dụ: Chọn mỗi món một cái]]', '[[Ví dụ: Bấm Lưu]]'],
            expected: '[[Ví dụ: Tổng tiền là 300.000 đồng. Đáp án: bảng tính mẫu, kế toán đã duyệt]]',
            agent: 'todo',
            tester: 'todo',
            evidence: '',
        },
    ],
};
