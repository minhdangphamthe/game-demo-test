# Handoff cho phiên agent tiếp theo

## Bắt đầu từ đâu

- Repo `nomonkeylikegame-a11y/game-demo-test`. Nhánh chơi được là `demo/01-basic-gameplay`. Nhánh này có hai màn Basic. `main` là commit nền `d93b9b2`. [Nhánh Basic Gameplay](https://github.com/nomonkeylikegame-a11y/game-demo-test/tree/demo/01-basic-gameplay)
- Mở `README.txt` để lấy hướng dẫn chạy, cách giải hai level và các giả định. Mở `docs/basic-gameplay-review.md` để xem đối chiếu frame, phát hiện code review và bảng chấm. [README](README.txt) · [Báo cáo](docs/basic-gameplay-review.md)
- Phạm vi triển khai đã hoàn thành là **Basic Gameplay**. Challenge 1 và Challenge 2 hiện có tư liệu tham chiếu. Đề đánh dấu Challenge 2 là tùy chọn. Tiếp tục theo từng demo khi người dùng yêu cầu.
- PDF chỉ định **Cocos Creator 2.4.15 và JavaScript**. Người dùng yêu cầu code gọn, tên rõ ràng, ít comment, có lint và kiểm thử thật. Mọi thay đổi gameplay hoặc UI cần có căn cứ từ yêu cầu đã duyệt, PDF hoặc video tương ứng.

## Khôi phục tư liệu

Tư liệu nằm trong commit `a53dd8b` trên nhánh cục bộ `reference/athena-materials`, thư mục `test-materials/`. Nhánh này được đóng thành file `athena-test-materials.bundle`. Khi chuyển phiên, gửi kèm bundle hoặc lấy lại từ link tải trong cuộc trò chuyện đã tạo nó. Bundle đã được clone thử thành công.

Trong checkout của repo, có thể nhập nhánh tư liệu và mở nó bằng worktree riêng.

```sh
git fetch /path/to/athena-test-materials.bundle refs/heads/reference/athena-materials:refs/heads/reference/athena-materials
git worktree add ../game-demo-test-materials reference/athena-materials
```

| Vị trí trong `test-materials/` | Nội dung |
| --- | --- |
| `[Athena Studio] Mobile Game Developer Test - Cocos.pdf` | Đề gốc |
| `videos/` | `BasicGameplay.mov`, `Challenge1.mov`, `Challenge2.mov` nguyên bản |
| `frames/basic-gameplay/` | 2.505 frame, 486 × 868 |
| `frames/challenge-1/` | 1.150 frame, 452 × 812 |
| `frames/challenge-2/` | 1.954 frame, 452 × 812 |
| `assets/` | Bốn MP3 đã dùng, ba gói Kenney CC0, hai icon Lucide và 26 texture Athena |

Mỗi thư mục frame có `index.csv` chứa timestamp và PTS theo video gốc. Ảnh WebP dùng chất lượng 90. Video MOV được giữ nguyên để cần thì kiểm lại nguồn. Ba MOV chỉ có video stream, nên SFX của demo được đánh giá theo sự kiện phát.

## Cấu trúc Basic Gameplay

- `assets/scenes/basic-gameplay.fire` là scene vào game. Giữ các file `.meta` đi kèm để giữ UUID của scene, script và asset.
- `puzzle-config.js` chứa hai level PETS và SKY, màu, kích thước, timing và cue audio. `puzzle-board.js` giữ trạng thái bàn, các đoạn kéo hợp lệ và ô ghim. `word-matcher.js` dò đường từ ô ghim bằng backtracking, không dùng lại ô.
- `puzzle-presenter.js` điều phối input, ghép từ, điểm và chuyển màn. `puzzle-game.js` gắn sự kiện Cocos. Các file view giữ phần dựng UI, animation và viewport. Đây là MVP, với model chạy được trong Node.
- Bản review sửa hiện tượng đi chéo khi rẽ nhanh, rollback khi hủy kéo, thứ tự tween ở khay từ và thời điểm cộng điểm khi Continue. Demo dùng đồ họa và level riêng. Khi kết thúc level thứ hai, điểm được cộng lúc thẻ thưởng xuất hiện vì đó là level cuối.

## Chạy lại và kiểm chứng

```sh
git clone --branch demo/01-basic-gameplay https://github.com/nomonkeylikegame-a11y/game-demo-test.git
cd game-demo-test
npm ci
npm run lint
npm test
npx playwright install chromium
npm run test:browser -- http://localhost:7456/
```

Dùng Node 20.19 trở lên theo README. Với lệnh browser, trước tiên mở project bằng Creator 2.4.15 và chạy Preview, hoặc phục vụ Web Mobile build qua HTTP. Thay URL bằng URL đang phục vụ scene. Có thể đặt `CHROMIUM_PATH` để dùng Chromium có sẵn và `GAME_SCREENSHOTS` để lưu ảnh kiểm thử.

Bản Web Mobile do Cocos Creator 2.4.15 xuất đã qua Chromium ở cả hai viewport cảm ứng và luồng chuột/resize. Giao diện và hiệu ứng dùng PNG Sprite và BitmapFont. Trình duyệt dùng WebGL. Lượt kiểm thử này dùng Chromium giả lập kích thước màn hình, chưa dùng điện thoại vật lý.

## Căn cứ cho các bước sau

- **Basic**. Các mốc hữu ích là frame 00422 ở 7,200 s khi từ đổi màu, 00450 ở 7,667 s khi chữ bay lên, 00494 và 01130 cho vị trí hàng mới và hàng cũ, và 01358 / 01430 cho thời điểm chuyển điểm sau Continue. [Báo cáo đối chiếu](docs/basic-gameplay-review.md)
- **Challenge 1**. Đề yêu cầu bàn khác kích thước và hình dạng, cùng Freeze giảm một đơn vị cho tất cả chữ bị đóng băng mỗi lần xóa từ. Video khoảng 9–12 s cho thấy sau khi ghép `PEA`, chữ `I` xuất hiện sau lớp băng và còn trên bàn để dùng trong `LILY`. Ghi rõ cách diễn giải hành vi này trong README khi triển khai. [Challenge 1](https://drive.google.com/file/d/1gaAVXuTbeWUgs5AkcLNt5QOZnHYF2ZdS/view)
- **Challenge 2 tùy chọn**. Cần cụm 2–3 chữ di chuyển cùng nhau và Freeze theo cấu hình. Video cho thấy cụm dọc `OW` và cụm chữ L `INK` giữ hình khi di chuyển. Quy tắc xóa một phần cụm vẫn chưa được xác định trong tài liệu đã xem. [Challenge 2](https://drive.google.com/file/d/12XdY2oEmwQn6r_JF1wEqfl7gtq8eCvw2/view)
- Khi triển khai giai đoạn tiếp theo, tạo nhánh demo riêng từ bản ổn định gần nhất, kiểm thử theo PDF và các frame tương ứng, rồi ghi kết quả thực tế và giới hạn xác minh. Điều kiện bàn giao theo đề là ZIP toàn project qua link cloud, kèm README có hướng dẫn build, chạy, test và giả định.

Bảng tự chấm trong báo cáo dùng trọng số bằng nhau vì PDF không có thang điểm chính thức. Basic đạt 5/5 tiêu chí và toàn bộ phần bắt buộc hiện đạt 6/9. Challenge 1 và ZIP của bản đầy đủ còn thiếu. Challenge 2 được tính riêng là phần tùy chọn.

## Feedback và kiểm thử mở rộng

Nhánh này có 2 màn và 14 test Node. Presenter phát cue từ kết quả của model qua callback trong `puzzle-game.js`. View dùng `PuzzleEffects` cho các tween sprite và bitmap font. `PuzzleAudio` dùng bảng `sounds` trong cấu hình, thêm cue `combo` và nhạc nền loop 0.12. Callback này là điểm gắn thêm hiệu ứng, screen shake hoặc haptic adapter theo nền tảng. [Bảng cue và cách mở rộng](docs/feedback-review.md)

Ảnh gameplay và audio mới đã được kiểm trên bản Netlify. Bộ so sánh với frame nguồn ở `test-materials/review/feedback/` trong bundle tư liệu.
