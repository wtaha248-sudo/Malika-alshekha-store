UPDATE records SET fields = replace(fields, 'الهاجرى', 'عميل 1') WHERE fields LIKE '%الهاجرى%';
--> statement-breakpoint
UPDATE records SET fields = replace(fields, 'Al-Hajri', 'Customer 1') WHERE fields LIKE '%Al-Hajri%';
--> statement-breakpoint
UPDATE records SET title = 'عميل 1' WHERE title = 'الهاجرى';
