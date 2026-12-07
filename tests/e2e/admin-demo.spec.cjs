const {test,expect}=require('@playwright/test');
const origin='http://127.0.0.1:4174';
const pages={dashboard:'Dashboard',membership:'Membership Management',attendance:'Attendance',finance:'Financial Management',events:'Programme Management',ministry:'Ministry Management',media:'Media Management',care:'Pastoral Care',communications:'Communications',reports:'Reports & Analytics',settings:'Settings'};
for(const width of [320,768,1440])test('all administration modules at '+width,async({page})=>{
 await page.setViewportSize({width,height:900});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const [key,label] of Object.entries(pages)){
 await page.goto(origin+'/#'+key);await expect(page.locator('h1')).toHaveText(label);
 await expect(page.locator('.preview-warning')).toContainText('fictional');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+2);
 if(key!=='dashboard')await expect(page.locator('tbody tr').first()).toBeVisible();
 }
 expect(errors).toEqual([]);
});
test('programme demo creates and advances a fictional draft',async({page})=>{
 await page.goto(origin+'/#events');
 await page.getByRole('button',{name:'Create sample programme'}).click();
 await page.getByLabel('Programme',{exact:true}).fill('Demo browser fixture');
 await page.getByLabel('Date',{exact:true}).fill('2099-01-01');
 await page.getByRole('button',{name:'Save sample',exact:true}).click();
 await page.getByRole('searchbox').fill('Demo browser fixture');
 const row=page.locator('tbody tr').filter({hasText:'Demo browser fixture'});
 await row.getByRole('button',{name:'Submit for review'}).click();
 await row.getByRole('button',{name:'Publish sample'}).click();
 await row.getByRole('button',{name:'Archive'}).click();
 await expect(row).toContainText('archived');
 await page.reload();await expect(page.locator('tbody')).not.toContainText('Demo browser fixture');
});
test('finance form updates summary without external writes',async({page})=>{
 await page.goto(origin+'/#finance');
 await page.getByRole('button',{name:'Add sample transaction'}).click();
 await page.getByLabel('Transaction',{exact:true}).fill('Demo expense fixture');
 await page.getByLabel('Category',{exact:true}).selectOption('Expense');
 await page.getByLabel('Amount (GHS)',{exact:true}).fill('30');
 await page.getByRole('button',{name:'Save sample',exact:true}).click();
 await expect(page.locator('tbody')).toContainText('Demo expense fixture');
 await expect(page.locator('.demo-insights')).toContainText('300');
});

test('department hub reflects confirmed structure and official branding',async({page})=>{await page.goto(origin+'/#dashboard');await expect(page.locator('.department-hub-card h3')).toHaveText(['Administration','Media and Tech','Protocol','Finance']);for(const selector of ['img.brand-monogram','img.hero-watermark']){const logo=page.locator(selector);await expect(logo).toHaveAttribute('src','gracehill_logo.jpg');await expect.poll(()=>logo.evaluate(img=>img.naturalWidth)).toBeGreaterThan(0);}await page.locator('.department-hub-card').filter({hasText:'Protocol'}).getByRole('button',{name:'Team coordination'}).click();await expect(page.locator('h1')).toHaveText('Ministry Management');});

test('every module has a distinct overview in both appearances',async({page})=>{await page.goto(origin+'/#membership');for(const mode of ['light','dark']){if(mode==='dark')await page.locator('#adminThemeToggle').click();for(const key of Object.keys(pages).filter(k=>k!=='dashboard')){await page.evaluate(k=>location.hash=k,key);await expect(page.locator('body')).toHaveAttribute('data-admin-module',key);await expect(page.locator('.module-banner h2')).toBeVisible();await expect(page.locator('.module-banner-action')).toBeEnabled();await expect(page.locator('.demo-panel h2')).not.toHaveText('Record management');}await expect(page.locator('html')).toHaveAttribute('data-admin-appearance',mode);}});

test('admin navigation keeps headings clean and keyboard controls visibly focused',async({page})=>{await page.goto(origin+'/#membership');const heading=page.locator('#adminPageTitle');await expect(heading).toHaveText('Membership Management');expect(await heading.evaluate(n=>document.activeElement===n)).toBe(false);await page.getByRole('button',{name:'Attendance',exact:true}).click();await expect(heading).toHaveText('Attendance');await expect(heading).toHaveCSS('outline-style','none');await page.locator('.module-banner-action').click();await expect(page.locator('.admin-reading-target')).toHaveCSS('outline-style','none');await page.locator('#adminThemeToggle').click();await page.keyboard.press('Tab');const focused=page.locator(':focus');await expect(focused).toHaveCSS('outline-style','solid');});
