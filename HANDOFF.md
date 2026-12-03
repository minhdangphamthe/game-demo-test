# Handoff cho phiên agent tiếp theo

## Trạng thái

- Repo `nomonkeylikegame-a11y/game-demo-test`. Nhánh `demo/01-basic-gameplay` giữ hai màn Basic đã duyệt. Nhánh `demo/02-dynamic-grid-freeze` là bản đầy đủ phần bắt buộc, nối tiếp PETS, SKY, TREES và SPACE trong cùng một scene. [Basic](https://github.com/nomonkeylikegame-a11y/game-demo-test/tree/demo/01-basic-gameplay) · [Basic và Challenge 1](https://github.com/nomonkeylikegame-a11y/game-demo-test/tree/demo/02-dynamic-grid-freeze)
- PDF chỉ định **Cocos Creator 2.4.15 và JavaScript**. Người dùng yêu cầu code gọn, tên rõ ràng, ít comment, có lint và kiểm thử thật. Chỉ bổ sung tính năng theo yêu cầu hoặc hành vi có nguồn đối chiếu.
- Challenge 2 là tùy chọn. Nhánh hiện tại đã bao gồm Basic và Challenge 1. Các cụm chữ 2–3 ô và Freeze cấp cụm thuộc giai đoạn tiếp theo nếu người dùng yêu cầu.
- [README.txt](README.txt) có cách build, chạy, giải từng màn và các giả định. [Báo cáo Basic](docs/basic-gameplay-review.md) ghi kết quả lịch sử của nhánh Basic. [Báo cáo Challenge 1](docs/challenge-1-review.md) ghi đối chiếu và kết quả của bản bốn màn.

## Tư liệu và toàn bộ frame

Tư liệu ở commit `a53dd8b` trên nhánh cục bộ `reference/athena-materials`, trong `test-materials/`. Nhánh này được đóng trong `athena-test-materials.bundle`. Tải bundle từ đường dẫn bàn giao trong cuộc trò chuyện và gửi kèm khi chuyển phiên.

```sh
git fetch /path/to/athena-test-materials.bundle refs/heads/reference/athena-materials:refs/heads/reference/athena-materials
git worktree add ../game-demo-test-materials reference/athena-materials
```

| Vị trí trong `test-materials/` | Nội dung |
| --- | --- |
| `[Athena Studio] Mobile Game Developer Test - Cocos.pdf` | Đề gốc |
| `videos/` | Ba MOV nguyên bản gồm Basic Gameplay, Challenge 1 và Challenge 2 |
| `frames/basic-gameplay/` | 2.505 frame, 486 × 868 |
| `frames/challenge-1/` | **1.150 frame, 452 × 812**, `index.csv` theo PTS, `review-checkpoints.csv` và README đối chiếu |
| `frames/challenge-2/` | 1.954 frame, 452 × 812 |
| `assets/` | Bốn MP3 đã dùng, ba gói Kenney CC0, hai icon Lucide và 26 texture Athena |

Các ảnh WebP có nguyên kích thước và thứ tự trình chiếu. Số thứ tự bắt đầu từ 1. Để tái xuất từ MOV, dùng `-fps_mode passthrough` và đối chiếu số ảnh với `ffprobe -count_frames`. Khi dựng chỉ mục, lấy `best_effort_timestamp` theo `time_base` của stream thay vì suy từ FPS danh nghĩa. Ba MOV chỉ có video stream. SFX của demo được đánh giá theo hành vi phát.

Frame Challenge 1 cần xem gồm **00001** để thấy lưới khuyết và Freeze 1, **00560–00605** cho thời điểm tan băng, **00800** cho chữ I tham gia từ sau đó và **01010** cho màn hoàn thành. Counter 2 được kiểm thử bằng level SPACE do project tự thiết kế.

## Cấu trúc và quyết định gameplay

- `assets/scenes/basic-gameplay.fire` là scene vào game của cả bốn màn. Giữ các file `.meta` khi sao chép project để giữ UUID.
- `puzzle-config.js` khai báo từng board. `null` là ô trống, `#` là ô khuyết. Một tile có thể dùng `{ letter: 'I', freeze: 1 }`. `PuzzleBoard` giữ mask ô hợp lệ và trạng thái tile. `WordMatcher` duyệt đường kề theo hàng/cột từ ô ghim.
- `PuzzlePresenter` điều phối lượt kéo, lượt xóa, điểm và chuyển màn. View dùng lại bàn và khay Basic, vẽ thêm badge băng khi bộ đếm dương. Model và matcher chạy độc lập với Cocos trong Node.
- Ô Freeze đứng yên và không tham gia ghép khi bộ đếm dương. Mỗi từ được xóa làm tất cả bộ đếm dương giảm đúng một. Khi về 0, lớp băng biến mất và chữ ở nguyên ô. Đó là cách diễn giải theo chữ I trong video. Reset phục hồi trạng thái ban đầu. Continue nhận 10 điểm và chuyển màn. Màn cuối cộng thưởng khi thẻ hoàn thành hiện, tổng là 40 điểm.

## Chạy lại kiểm thử

```sh
git clone --branch demo/02-dynamic-grid-freeze https://github.com/nomonkeylikegame-a11y/game-demo-test.git
cd game-demo-test
npm ci
npm run lint
npm test
npx playwright install chromium
npm run test:browser -- http://localhost:7456/
```

Dùng Node 20.19 trở lên. URL phải phục vụ scene Cocos. Có thể chỉ định `CHROMIUM_PATH` và `GAME_SCREENSHOTS` để dùng trình duyệt có sẵn và lưu ảnh. `tests/challenge-1.test.js` bao phủ lưới khuyết, Freeze, reset và ghép sau tan băng. `tests/gameplay.browser.js` chạy cả bốn màn và kiểm SFX, điểm, thao tác touch và chuột.

Bản Web Mobile do Cocos Creator 2.4.15 xuất đã qua Chromium ở cả hai viewport cảm ứng và luồng chuột/resize. Giao diện và hiệu ứng dùng PNG Sprite và BitmapFont. Trình duyệt dùng WebGL. Lượt kiểm thử này dùng Chromium giả lập kích thước màn hình, chưa dùng điện thoại vật lý.

## Nếu tiếp tục Challenge 2

Challenge 2 yêu cầu 2–3 chữ giữ hình khi di chuyển và hỗ trợ Freeze cho cả cụm. Đối chiếu cụm dọc OW, cụm chữ L INK và file `frames/challenge-2/index.csv` trước khi chọn biểu diễn dữ liệu. Quy tắc xóa một phần cụm cần được xác định và ghi trong README. [Challenge 2](https://drive.google.com/file/d/12XdY2oEmwQn6r_JF1wEqfl7gtq8eCvw2/view)

## Feedback và kiểm thử mở rộng

Nhánh này có 4 màn và 18 test Node. Presenter phát cue từ kết quả của model qua callback trong `puzzle-game.js`. View dùng `PuzzleEffects` cho các tween sprite và bitmap font. `PuzzleAudio` dùng bảng `sounds` trong cấu hình, thêm cue `combo` và nhạc nền loop 0.12. Callback này là điểm gắn thêm hiệu ứng, screen shake hoặc haptic adapter theo nền tảng. [Bảng cue và cách mở rộng](docs/feedback-review.md)

Ảnh gameplay và audio mới đã được kiểm trên bản Netlify. Bộ so sánh với frame nguồn ở `test-materials/review/feedback/` trong bundle tư liệu.
