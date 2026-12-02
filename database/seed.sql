-- Sample data for local testing.
-- Run AFTER schema.sql.

USE mamar_shop;

INSERT INTO products
  (slug, title, description, fabric, regular_price, offer_price,
   inside_dhaka_charge, outside_dhaka_charge, sizes, image_urls, size_chart, is_active)
VALUES
(
  'floral-summer-threepiece',
  'ফ্লোরাল সামার থ্রি-পিস',
  'গরমের জন্য আরামদায়ক থ্রি-পিস। সুন্দর ফ্লোরাল প্রিন্ট, ঘরে বা বাইরে পরার জন্য উপযুক্ত। মেশিনে ধোয়া যায়।',
  'সফট লিনেন কটন',
  1200,
  850,
  70,
  130,
  '["M","L","XL","XXL"]',
  '[]',
  'M: বুক ৩৮", L: বুক ৪০", XL: বুক ৪২", XXL: বুক ৪৪"',
  1
),
(
  'embroidery-kurti',
  'হ্যান্ড এমব্রয়ডারি কুর্তি',
  'হাতে করা এমব্রয়ডারি কাজের কুর্তি। ঈদ, পূজা বা যেকোনো অনুষ্ঠানের জন্য পারফেক্ট। প্রিমিয়াম মানের কাপড়।',
  'জর্জেট',
  1500,
  1100,
  70,
  130,
  '["S","M","L","XL"]',
  '[]',
  'S: বুক ৩৬", M: বুক ৩৮", L: বুক ৪০", XL: বুক ৪২"',
  1
);
