-- ============================================
-- Seed Data for Course Contract Platform
-- ============================================

-- Course Plans
INSERT INTO course_plans (name, description, price, features, is_active, sort_order) VALUES
('全額轉帳', '一次付清，享有最優惠價格', 29800.00, '["完整課程影片","線上作業批改","1對1輔導"]', true, 1),
('全額刷卡', '信用卡一次付清', 29800.00, '["完整課程影片","線上作業批改","1對1輔導"]', true, 2),
('刷卡分3期', '信用卡分3期付款', 29800.00, '["完整課程影片","線上作業批改","1對1輔導"]', true, 3),
('刷卡分6期', '信用卡分6期付款', 29800.00, '["完整課程影片","線上作業批改","1對1輔導"]', true, 4),
('其他（額度問題按這裡）', '其他付款方式，請聯繫LINE客服', 0.00, '[]', true, 5);

-- Contract
INSERT INTO contracts (title, content, version, is_active) VALUES
('韋大期貨衝刺班課程服務合約書（律師修改版）', '合約內容以圖片形式呈現於前端', '1.0', true);
