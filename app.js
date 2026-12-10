'use strict';
(() => {
  const data = JSON.parse(document.getElementById('project-data').textContent);
  const projects = new Map(data.projects.map(p => [p.id, p]));
  const categories = new Map(data.categories.map(c => [c.id, c.title]));
  const $ = id => document.getElementById(id);
  const cards = [...document.querySelectorAll('.project')];
  const categoryButtons = [...document.querySelectorAll('.category')];
  const dialog = $('achievement-dialog');
  const number = n => new Intl.NumberFormat('ar-OM').format(n);
  const projectCount = n => n === 0 ? 'لا مشاريع مطابقة' : n === 1 ? 'مشروع رئيسي واحد' : n === 2 ? 'مشروعان رئيسيان' : `${number(n)} مشاريع رئيسية`;
  const normalize = s => s.normalize('NFKD').replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').toLowerCase();
  let selected;
  let toastTimer;
  const toast = message => {
    clearTimeout(toastTimer);
    $('status').textContent = message;
    toastTimer = setTimeout(() => { $('status').textContent = ''; }, 6000);
  };
  const filter = () => {
    const query = normalize($('search').value.trim());
    const category = $('category').value;
    const year = $('year').value;
    let count = 0;
    cards.forEach(card => {
      const visible = (category === 'all' || card.dataset.category.split(' ').includes(category))
        && (year === 'all' || card.dataset.years.split(' ').includes(year))
        && normalize(card.dataset.search).includes(query);
      card.hidden = !visible;
      if (visible) count++;
    });
    categoryButtons.forEach(button => button.setAttribute('aria-pressed', String(category === button.dataset.category)));
    $('result-count').textContent = projectCount(count);
    $('empty').hidden = count > 0;
    $('year-note').hidden = year === 'all';
  };
  const sourceDateText = source => source.created && source.updated
    ? `${source.kind === 'site' ? 'إنشاء الموقع' : 'إنشاء المستودع'}: ${source.created}؛ آخر تحديث: ${source.updated}`
    : `مراجعة الشاهد: ${source.reviewed}`;
  const plainText = p => [
    `عنوان الإنجاز: ${p.title}`,
    'إعداد وتطوير: الأستاذ خليل البلوشي',
    `نطاق السجل: ${data.scope}`,
    `مجالات إجادة المقترحة: ${p.categories.map(id => categories.get(id)).join("، ")}`,
    `وصف العمل المنفّذ: ${p.achievement}`,
    `الفائدة المستهدفة: ${p.benefit}`,
    `مؤشر مقترح لقياس الأثر: ${p.metric}`,
    'فترة التنفيذ الفعلية ونتائج القياس: تُستكمل بعد التحقق.',
    ...(p.components ? ['مكونات المشروع (موارد تابعة وليست إنجازات مستقلة):', ...p.components.map(m => m.title)] : []),
    'الشواهد:',
    ...p.sources.map(s => `${s.title}${s.note ? ' — ' + s.note : ''}\n${s.url}\n${sourceDateText(s)}`),
    'تاريخ مراجعة السجل: 2026-12-10. التصنيف مقترح ولا يمثل اعتمادًا رسميًا من إجادة.'
  ].join('\n\n');
  const node = (tag, text, className) => {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  };
  const open = p => {
    selected = p;
    const content = $('dialog-content');
    content.replaceChildren();
    const title = node('h2', p.title); title.id = 'dialog-title';
    content.append(title);
    const fields = node('dl');
    [ ['إعداد وتطوير', 'الأستاذ خليل البلوشي'], ['نطاق السجل', data.scope], ['مجالات إجادة المقترحة', p.categories.map(id => categories.get(id)).join('، ')], ['العمل المنفّذ', p.achievement], ['الفائدة المستهدفة', p.benefit], ['مؤشر مقترح لقياس الأثر', p.metric], ['فترة التنفيذ ونتائج القياس', 'تُستكمل بعد التحقق؛ تواريخ مصادر الشواهد أدناه ليست بديلًا عن فترة التنفيذ الفعلية.'] ].forEach(([label,value]) => fields.append(node('dt', label), node('dd', value)));
    content.append(fields);
    if(p.components) {
      content.append(node('h3', 'مكونات المشروع'));
      const components = node('ul');
      p.components.forEach(m => components.append(node('li', m.title)));
      content.append(components, node('p', 'تُحتسب هذه الموارد ضمن مشروع ارتقِ مرة واحدة.', 'classification-note'));
    }
    content.append(node('h3', 'الشواهد الرقمية'));
    const list = node('ul', '', 'sources');
    p.sources.forEach(source => {
      const item = node('li');
      const link = node('a', source.title); link.href = source.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
      item.append(link, node('small', `${sourceDateText(source)}${source.note ? ' · ' + source.note : ''}`));
      list.append(item);
    });
    content.append(list);
    if (!dialog.open) dialog.showModal();
    $('close-dialog').focus();
  };
  const copy = async p => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('clipboard unavailable');
      await navigator.clipboard.writeText(plainText(p));
      toast('نُسخ نص الإنجاز وشواهده. راجع فترة التنفيذ ونتائج القياس قبل إدخاله في إجادة.');
    } catch {
      open(p);
      const area = node('textarea', '', 'manual-copy');
      area.value = plainText(p); area.readOnly = true; area.setAttribute('aria-label', 'نص الإنجاز للنسخ اليدوي');
      $('dialog-content').append(area); area.focus(); area.select();
      toast('تعذّر النسخ التلقائي. حُدّد النص للنسخ يدويًا.');
    }
  };
  $('search').addEventListener('input', filter);
  $('category').addEventListener('change', filter);
  $('year').addEventListener('change', filter);
  $('reset').addEventListener('click', () => { $('search').value = ''; $('category').value = 'all'; $('year').value = 'all'; filter(); });
  categoryButtons.forEach(button => button.addEventListener('click', () => {
    $('category').value = $('category').value === button.dataset.category ? 'all' : button.dataset.category;
    filter(); $('achievements').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }));
  document.querySelectorAll('[data-open]').forEach(button => button.addEventListener('click', () => open(projects.get(button.dataset.open))));
  document.querySelectorAll('[data-copy]').forEach(button => button.addEventListener('click', () => copy(projects.get(button.dataset.copy))));
  $('close-dialog').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if(event.target === dialog) { const rect=dialog.getBoundingClientRect(); if(event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close(); } });
  $('copy-dialog').addEventListener('click', () => { if(selected) copy(selected); });
  $('print-dialog').addEventListener('click', () => { document.body.classList.add('print-card'); window.print(); });
  dialog.addEventListener('close', () => document.body.classList.remove('print-card'));
  let detailState = [];
  window.addEventListener('beforeprint', () => {
    detailState = [...document.querySelectorAll('details')].map(details => [details, details.open]);
    detailState.forEach(([details]) => { details.open = true; });
  });
  window.addEventListener('afterprint', () => {
    detailState.forEach(([details, wasOpen]) => { details.open = wasOpen; });
    document.body.classList.remove('print-card');
  });
  $('print').addEventListener('click', () => { document.body.classList.remove('print-card'); window.print(); });
  document.documentElement.classList.add('js');
  filter();
})();
