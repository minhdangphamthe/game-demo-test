# Handoff cho phiên agent tiếp theo

## Repo và trạng thái

- `demo/01-basic-gameplay` có PETS và SKY. `demo/02-dynamic-grid-freeze` thêm TREES và SPACE. `demo/03-connected-blocks` có cả năm màn, gồm COAST cho Challenge 2. [Basic](https://github.com/nomonkeylikegame-a11y/game-demo-test/tree/demo/01-basic-gameplay) · [Challenge 1](https://github.com/nomonkeylikegame-a11y/game-demo-test/tree/demo/02-dynamic-grid-freeze) · [Challenge 2](https://github.com/nomonkeylikegame-a11y/game-demo-test/tree/demo/03-connected-blocks)
- PDF yêu cầu **Cocos Creator 2.4.15 và JavaScript**. Người dùng yêu cầu code tinh gọn, lint, chạy thật, đối chiếu frame và dùng sprite thay cho vẽ Graphics hoặc Canvas. Scene dùng camera, PNG Sprite và BitmapFont. Bản web dùng WebGL.
- [README.txt](README.txt) có lệnh build, chạy, test, đường giải và giả định. [Review Basic](docs/basic-gameplay-review.md) · [Review Challenge 1](docs/challenge-1-review.md) · [Review Challenge 2 và checklist](docs/challenge-2-review.md)

## Tư liệu và frame

Tư liệu gốc và asset ở commit `a53dd8b` của `reference/athena-materials`, trong `test-materials/`. Nhánh này nằm trong bundle riêng. Khi chuyển phiên, gửi cùng `HANDOFF.md` và `athena-test-materials.bundle`. Ảnh chụp bản game nằm dưới `docs/screenshots/`.

```sh
git fetch /path/to/athena-test-materials.bundle refs/heads/reference/athena-materials:refs/heads/reference/athena-materials
git worktree add ../game-demo-test-materials reference/athena-materials
```

| Vị trí trong `test-materials/` | Nội dung |
| --- | --- |
| `[Athena Studio] Mobile Game Developer Test - Cocos.pdf` | Đề gốc |
| `videos/` | Ba MOV nguyên bản |
| `frames/basic-gameplay/` | 2.505 frame, 486 × 868 |
| `frames/challenge-1/` | 1.150 frame, 452 × 812 |
| `frames/challenge-2/` | 1.954 frame, 452 × 812, có danh sách 33 mốc gần mỗi giây |
| `assets/` | PNG và font dùng chung, nhạc nền, năm SFX, giấy phép và asset tham chiếu |
| `review/` | Ba ảnh đối chiếu cạnh nhau và contact sheet của hai Challenge |

Mỗi frame có ảnh WebP ở kích thước nguồn và dòng riêng trong `index.csv` theo PTS. Hai Challenge có `one-second-sample.csv` và `review-checkpoints.csv`. Basic có gói mẫu 35 frame. Khi trích lại, dùng `ffmpeg -fps_mode passthrough`, đối chiếu số lượng với `ffprobe -count_frames` và lấy mốc theo `best_effort_timestamp` cùng `time_base`. Ba MOV chỉ có video stream. SFX được kiểm tra theo thứ tự phát trong bản chạy.

- **Basic**. Mốc 00001, 00422, 00450, 00494, 01172, 01358 và 01430 bao phủ lưới, màu từ, bay lên khay, VFX, thưởng và chuyển màn.
- **Challenge 1**. Mốc 00001 cho lưới khuyết, 00560–00605 cho tan băng, 00800 cho chữ I được dùng lại, 01010 cho hoàn thành. SPACE kiểm thêm counter 2.
- **Challenge 2**. Mốc 00001 cho OW dọc và INK chữ L. 00744–00864 cho dịch cụm INK, đổi màu và bay chữ. 00954, 01224, 01719 và 01824 cho các lượt di chuyển và ghép OW. 01914 là hoàn thành. COAST kiểm Freeze cấp cụm theo PDF.

## Cấu trúc và quyết định

- `assets/scenes/basic-gameplay.fire` là entry scene. Giữ các file `.meta` để bảo toàn UUID khi sao chép.
- `puzzle-config.js` chứa dữ liệu màn, layout, màu, thời lượng và SFX. `null` là ô trống, `#` là ô khuyết. Freeze một chữ dùng `{ letter: 'I', freeze: 1 }`. Freeze cấp cụm nằm trên mục `blocks` cùng tọa độ thành viên.
- `PuzzleBoard` và `WordMatcher` chạy độc lập với Cocos. `PuzzlePresenter` điều phối input, điểm và chuyển màn. `BoardView` dựng Sprite và chạy tween từ trạng thái model.
- Mỗi từ được xóa giảm bộ đếm Freeze đúng một. Tại 0, chữ giữ nguyên vị trí và có thể kéo. Cụm dịch cùng nhau khi giữ bất kỳ chữ nào. Một từ cần dùng trọn cụm để xóa. Cancel hoàn nguyên vị trí, Reset phục hồi Freeze ban đầu. Nhánh ba kết thúc ở 50 điểm.

## Chạy lại kiểm thử

```sh
git clone --branch demo/03-connected-blocks https://github.com/nomonkeylikegame-a11y/game-demo-test.git
cd game-demo-test
npm ci
npm run lint
npm test
npx playwright install chromium
npm run test:browser -- http://localhost:7456/
```

Dùng Node 20.19 trở lên. URL phải phục vụ màn Cocos. Có thể đặt `CHROMIUM_PATH` và `GAME_SCREENSHOTS` để chọn trình duyệt và lưu ảnh. Đặt `CHROMIUM_SOFTWARE_GL=1` nếu dùng Chromium với SwiftShader.

Số test Node theo nhánh là **14, 18 và 24**. Cocos Creator 2.4.15 xuất cả ba bản Web Mobile release. Playwright chơi đủ số màn theo nhánh với touch ở 390 × 844 và 320 × 568, cùng ca chuột và resize. Test kiểm việc bắt đầu phát Web Audio buffer. Thiết bị vật lý còn chưa được kiểm tra. Checklist trên nhánh ba là 9/9 mục bắt buộc và 2/2 mục tùy chọn. PDF không có rubric số.

## Feedback và kiểm thử mở rộng

Nhánh này có 5 màn và 24 test Node. Presenter phát cue từ kết quả của model qua callback trong `puzzle-game.js`. View dùng `PuzzleEffects` cho các tween sprite và bitmap font. `PuzzleAudio` dùng bảng `sounds` trong cấu hình, thêm cue `combo` và nhạc nền loop 0.12. Callback này là điểm gắn thêm hiệu ứng, screen shake hoặc haptic adapter theo nền tảng. [Bảng cue và cách mở rộng](docs/feedback-review.md)

Ảnh gameplay và audio mới đã được kiểm trên bản Netlify. Bộ so sánh với frame nguồn ở `test-materials/review/feedback/` trong bundle tư liệu.

[Báo cáo đối chiếu PDF của cả ba demo](docs/demo-audit.md)
