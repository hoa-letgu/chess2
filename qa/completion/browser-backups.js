async page => {
  const checks=[],errors=[];
  const check=(name,pass)=>{checks.push({name,pass:!!pass});if(!pass)throw Error(name);};
  const context=await page.context().browser().newContext();
  const admin=await context.newPage();admin.on('pageerror',e=>errors.push(e.message));
  await admin.goto('http://127.0.0.1:5187/#admin');
  await admin.getByLabel('Tên đăng nhập',{exact:true}).fill('qa_admin');
  await admin.getByLabel('Mật khẩu',{exact:true}).fill('Qa_Local_12345');
  await admin.getByRole('button',{name:'Đăng nhập',exact:true}).click();
  await admin.getByRole('button',{name:'Quản lý sao lưu',exact:true}).click();
  check('File database backups enabled',await admin.getByRole('button',{name:'Sao lưu ngay',exact:true}).isEnabled());
  await admin.getByRole('button',{name:'Sao lưu ngay',exact:true}).click();
  await admin.getByText('Đã sao lưu và kiểm tra SQLite thành công.').waitFor();
  check('Admin creates verified backup',true);
  await admin.getByRole('button',{name:'Kiểm tra',exact:true}).first().click();
  await admin.getByText('Bản sao hợp lệ; việc này không ghi đè cơ sở dữ liệu đang dùng.').waitFor();
  check('Admin verifies saved backup',true);
  await admin.setViewportSize({width:1440,height:1000});
  await admin.getByRole('heading',{name:'Sao lưu SQLite'}).scrollIntoViewIfNeeded();
  await admin.screenshot({path:'qa/completion/backups-desktop.png'});
  await admin.setViewportSize({width:390,height:844});
  await admin.getByRole('heading',{name:'Sao lưu SQLite'}).scrollIntoViewIfNeeded();
  check('Admin phone has no page overflow',await admin.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await admin.screenshot({path:'qa/completion/backups-mobile.png'});
  check('No application runtime exceptions',errors.length===0);
  await context.close();await page.evaluate(data=>window.__completionBackups=data,{checks,errors});
  return {checks,errors};
}
