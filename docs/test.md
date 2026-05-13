Đây là nội dung của file Software Architecture Document mà tôi được nhóm trưởng yêu cầu điền vào:
```
Software Architecture Document 

1. Introduction
[The introduction of the Software Architecture Document provides an overview of the entire Software Architecture Document. It includes the purpose, scope, definitions, acronyms, abbreviations, references, and overview of the Software Architecture Document.]

2. Architectural Goals and Constraints 
[This section describes the software requirements and objectives that have some significant impact on the architecture; for example, safety, security, privacy, use of an off-the-shelf product, portability, distribution, and reuse. It also captures the special constraints that may apply: design and implementation strategy, development tools, team structure, schedule, legacy code, and so on.
Vietnamese: Phần này nêu các mục tiêu và ràng buộc của kiến trúc phần mềm. Các mục tiêu và ràng buộc này lấy từ yêu cầu phi chức năng trong tài liệu Vision. Ví dụ, các ràng buộc/mục tiêu như yêu cầu áp dụng ngôn ngữ lập trình, môi trường của ứng dụng (như web, mobile, hay cả hai), ràng buộc về bảo mật, hiệu năng, v.v… Các bạn chỉ cần gạch đầu dòng các mục tiêu và ràng buộc quan trọng ở đây thôi.]

3. Use-Case Model 
[This section includes the use case diagrams that are already modeled and presented in the use-case specification document.]

4. Logical View 
[This section describes the architecture with components and relationships among them. One or several diagrams showing the architecture are provided here. For each component, describe its responsibilities and/or services that are provided for other components. Each relationship should also indicate the means of communication, such as HTTP, HTTPS, Socket, LAN, Internet, etc.
The detail of each component is provided using the subsection below.]

Component: abc
[This section provides details for the component named “abc”. You need to include class diagrams for this component and explain key classes. For each component, create a section like this.]

Component: xyz
[This section provides details for the component named “abc”. You need to include class diagrams for this component and explain key classes. For each component, create a section like this.]

5. Deployment 
[Leave this section blank for PA3 if you are writing this document for PA4.
In this section, describe how the system is deployed by mapping the components in Section 4 to machines running them. For example, your mobile app is running on a mobile device (Android, iOS, etc), your server runs all components on the server side including the database]

6. Implementation View 
[Leave this section blank for PA3 if you are writing this document for PA4.
In this section, provide folder structures for your code for all components described in Section 4. ]
```
Hãy đóng vai một Kiến trúc sư phần mềm. Tôi sẽ cung cấp nội dung của 3 phần **e (Định nghĩa kiến trúc)**, **f (Thiết kế chi tiết)** và **g (Thiết kế mô hình ML)**. Nhiệm vụ của bạn là phân bổ và điền các thông tin này vào mẫu tài liệu **Software Architecture Document (SAD)** theo đúng các quy tắc sau:

1.  **Tại Mục 2 (Architectural Goals and Constraints):**
    *   Trích xuất các mục tiêu về ngôn ngữ lập trình, phong cách kiến trúc (MVC, n-tier...), các ràng buộc về công nghệ và hiệu năng từ nội dung phần **e**.
    *   Trình bày dưới dạng gạch đầu dòng.

2.  **Tại Mục 3 (Use-Case Model):**
    *   Điền các Use-case diagrams và mô tả luồng (main flow, alternative flows) nếu có trong dữ liệu đầu vào.

3.  **Tại Mục 4 (Logical View):**
    *   **Phần giới thiệu chung của Mục 4:** Trình bày sơ đồ tổng thể hệ thống, giải thích phong cách kiến trúc (MVC, 3-tier...), cách các thành phần kết nối (HTTP, Socket...) và ngôn ngữ sử dụng cho từng phần (từ nội dung phần **e**).
    *   **Các tiểu mục Component (4.x):** Với mỗi component được định nghĩa trong phần **e** và **f**, hãy tạo một mục riêng. Trong đó:
        *   Mô tả trách nhiệm (responsibility) của component.
        *   Chèn Class Diagram tương ứng của component đó (bao gồm thuộc tính, phương thức, quan hệ).
        *   Giải thích các class quan trọng trong diagram đó.
    *   **Bổ sung tiểu mục 4.Database:** Chèn Entity Relationship Diagram (ERD) và mô tả các bảng chính (từ nội dung phần **f**).
    *   **Bổ sung tiểu mục 4.User Interface Design:** Chèn ít nhất 5 màn hình thiết kế (Figma/Claude/Pencil) kèm mô tả (từ nội dung phần **f**).

4.  **Bổ sung Mục 7 - Machine Learning Model Design (hoặc tích hợp vào Mục 4 như một component đặc biệt):**
    *   Sử dụng toàn bộ nội dung phần **g** để điền vào đây.
    *   Bao gồm: Tên mô hình, cơ chế hoạt động, lý do lựa chọn, ưu điểm và nhược điểm/hạn chế.

5.  **Tại Mục 5 & 6:** Để trống (theo yêu cầu của mẫu).

**Yêu cầu trình bày:**
*   Giữ nguyên định dạng tiêu đề của file SAD gốc.
*   Nội dung viết rõ ràng, chuyên nghiệp, đúng thuật ngữ kỹ thuật.
*   Các phần mô tả phải khớp logic với các sơ đồ (diagrams).

Bây giờ, hãy bắt đầu xử lý
