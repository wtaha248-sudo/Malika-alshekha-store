UPDATE records SET
  fields = replace(replace(replace(replace(replace(fields,
    'شركة خطوة الشرق اللوجستية', 'شركة جلوبال للنقل'),
    'شركة خطوة الشرق للنقل', 'شركة جلوبال للخدمات اللوجستية'),
    'خطوة الشرق', 'جلوبال'),
    'Khotwa Al-Sharq', 'Global Logistics Services'),
    'Khotwa Company', 'Global Company'),
  title = replace(replace(replace(replace(replace(title,
    'شركة خطوة الشرق اللوجستية', 'شركة جلوبال للنقل'),
    'شركة خطوة الشرق للنقل', 'شركة جلوبال للخدمات اللوجستية'),
    'خطوة الشرق', 'جلوبال'),
    'Khotwa Al-Sharq', 'Global Logistics Services'),
    'Khotwa Company', 'Global Company');
