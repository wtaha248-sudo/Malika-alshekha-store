UPDATE records SET fields = replace(fields, '"عميل 1"', '"الهاجرى"') WHERE fields LIKE '%"عميل 1"%';
--> statement-breakpoint
UPDATE records SET fields = replace(fields, '"Customer 1"', '"Al-Hajri"') WHERE fields LIKE '%"Customer 1"%';
--> statement-breakpoint
UPDATE records SET title = 'الهاجرى' WHERE title = 'عميل 1';
