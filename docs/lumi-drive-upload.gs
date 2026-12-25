// 微光 Lumi · 学生交功课的照片存进老师自己的 Google Drive（Google Apps Script）
// 放法：script.google.com → 新项目 → 全部贴上 → 把 LUMI_KEY 换成设置页「Claude 改功课钥匙」→ 按一次「执行 setup」允许权限
//       → 部署 → 新部署 → 类型「网页应用」，执行身份「我」，谁可以使用「任何人」→ 把网址贴进 dist/cloud-config.js 的 drive。
// 照片会放在 Drive 的「微光功课 / 年级科目 / 功课 / 学生」资料夹；每个文件「知道链接的人可以看」（编号随机，猜不到），微光才看得到。
const SUPABASE = 'https://hdefvgmdvmnhldulzlgm.supabase.co';
const PUBLIC_KEY = 'sb_publishable_Ur42R3n_tDjmxhnDgwxvhw_rdZTpFmQ';
const LUMI_KEY = '把改功课钥匙贴在这里';
const ROOT = '微光功课';
const TYPES = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', pdf: 'application/pdf' };

// 第一次：直接按上面的「Run」（执行 setup），Google 会问你准许存档案到 Drive、连接网络，按允许。
function setup() { DriveApp.getRootFolder(); folder(DriveApp.getRootFolder(), ROOT); return 'ok'; }
function doGet() { return out({ ok: true, app: 'lumi-drive' }); }

function rpc(name, body) {
  const r = UrlFetchApp.fetch(SUPABASE + '/rest/v1/rpc/' + name, {
    method: 'post', contentType: 'application/json', headers: { apikey: PUBLIC_KEY },
    payload: JSON.stringify(body), muteHttpExceptions: true });
  const t = r.getContentText();
  if (r.getResponseCode() >= 300) { const m = /LUMI_HW_\w+/.exec(t); throw new Error(m ? m[0] : 'UP'); }
  return JSON.parse(t);
}
function folder(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents);
    if (!TYPES[b.ext] || !/^[0-9a-f-]{36}$/.test(b.slot || '') || !b.data) return out({ error: 'LUMI_HW_INVALID' });
    const bytes = Utilities.base64Decode(b.data);
    if (bytes.length > 10 * 1024 * 1024) return out({ error: 'BIG' });
    // Supabase checks the slot is real, fresh (3 hours), the homework is still open and not over 15 pages.
    const info = rpc('lumi_hw_gfile', { p_key: LUMI_KEY, p_slot: b.slot, p_file: null });
    if (info.n >= 15) return out({ error: 'LUMI_HW_INVALID' });
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    let f;
    try { f = DriveApp.getRootFolder(); [ROOT].concat(info.folder).forEach(n => { f = folder(f, String(n).replace(/[\\/]/g, '-')); }); }
    finally { lock.releaseLock(); }
    const stamp = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HHmm');
    const file = f.createFile(Utilities.newBlob(bytes, TYPES[b.ext], stamp + ' 第' + (info.n + 1) + '页.' + b.ext));
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    const name = 'gd:' + file.getId() + '.' + b.ext;
    rpc('lumi_hw_gfile', { p_key: LUMI_KEY, p_slot: b.slot, p_file: name });
    return out({ name: name });
  } catch (err) { return out({ error: String((err && err.message) || err) }); }
}
