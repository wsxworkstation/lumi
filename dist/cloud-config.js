/* Supabase project for Lumi. The publishable key is meant to be public; data is protected by login + row level security. */
window.STUDYLOG_CLOUD={
  url:'https://hdefvgmdvmnhldulzlgm.supabase.co',
  key:'sb_publishable_Ur42R3n_tDjmxhnDgwxvhw_rdZTpFmQ',
  // 学生交功课的照片放老师 Google Drive：Drive 里上传小程序（Apps Script）的网址。空＝照旧放 Supabase。
  drive:'https://script.google.com/macros/s/AKfycbwexmg_Pej0LYg6rp5eQmrBO78WMKLwGuWJqckF898tz5KM21SkaHCak34ykzptl5ZC/exec'
};
/* A homework file's address. Drive files are "gd:<id>.<ext>"; older ones live in Supabase Storage. open=true gives the page to open it in. */
window.LumiHwFile=(n,open)=>{
  const m=/^gd:([\w-]+)\.(\w+)$/.exec(n);
  if(!m)return `${window.STUDYLOG_CLOUD.url}/storage/v1/object/public/lumi-hw/${n}`;
  return open||m[2]==='pdf'?`https://drive.google.com/file/d/${m[1]}/view`:`https://drive.google.com/thumbnail?id=${m[1]}&sz=w1600`;
};
