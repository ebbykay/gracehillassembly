const {test,expect}=require('@playwright/test');
const pages=['index','about','ministries','events','media','contact'];
for(const width of [320,768,1440]){
 for(const name of pages){
  test(name+' at '+width,async({page})=>{
   await page.setViewportSize({width,height:900});
   const errors=[];
   page.on('pageerror',err=>errors.push(err.message));
   await page.goto('/'+name+'.html');
   await expect(page.locator('h1')).toHaveCount(1);
   await expect(page.locator('h1')).toBeVisible();
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+2);
   const theme=page.locator('#themeToggle');
   await expect(theme).toBeVisible();
   const before=await page.locator('html').getAttribute('data-theme');
   await theme.click();
   await expect(page.locator('html')).not.toHaveAttribute('data-theme',before);
   expect(errors).toEqual([]);
  });
 }
}
test('public navigation never includes admin',async({page})=>{
 await page.goto('/index.html');
 await expect(page.locator('a[href*="admin.html"]')).toHaveCount(0);
});

test('homepage visitor journey',async({page})=>{
 await page.goto('/index.html');
 await expect(page.locator('main h1')).toHaveText('Raising Kingdom Giants');
 await expect(page.locator('.hero').getByRole('link',{name:'Get Directions'})).toHaveAttribute('href',/^https:\/\/www\.google\.com\/maps\/search/);
 await expect(page.locator('.hero')).toContainText('8:30 am–11:00 am');
 await expect(page.locator('.hero')).toContainText('adjacent to AF Electricals');
 await expect(page.locator('[data-next-all-night]')).toContainText('Next service');
 await expect(page.locator('.stats-container')).toHaveCount(0);
 await page.locator('.hero').getByRole('link',{name:'Contact the Church'}).click();
 await expect(page).toHaveURL(/contact\.html$/);
});

test('about page presents church purpose and beliefs',async({page})=>{
 await page.goto('/about.html');
 await expect(page.locator('main h1')).toHaveText('About Gracehill Assembly');
 await expect(page.locator('.vision-card h3')).toHaveText('Our Vision');
 await expect(page.locator('.mission-card h3')).toHaveText('Our Mission');
 await expect(page.locator('.belief-item')).toHaveCount(4);
 await expect(page.locator('.timeline')).toHaveCount(0);
 await page.getByRole('link',{name:'Plan Your Visit'}).click();
 await expect(page).toHaveURL(/contact\.html$/);
});

test('ministries category navigation and participation',async({page})=>{
 await page.goto('/ministries.html');
 await expect(page.locator('main h1')).toHaveText('Our Ministries');
 await expect(page.getByRole('navigation',{name:'Ministry categories'}).locator('a')).toHaveCount(5);
 await expect(page.locator('.ministry-card')).toHaveCount(9);
 await expect(page.locator('.age-card')).toHaveCount(2);
 await expect(page.getByRole('heading',{name:/Prison Ministry|Hospital Visitation/})).toHaveCount(0);
 await expect(page.locator('main a[href="#"]')).toHaveCount(0);
 await page.getByRole('link',{name:'Ask About Serving'}).click();
 await expect(page).toHaveURL(/contact\.html$/);
});

test('programme filters distinguish past and future published events',async({page})=>{
 const record=(title,start,end,published=true)=>({title,start,end,published,description:'Test fixture'});
 await page.route('**/data/programmes.json',route=>route.fulfill({json:[record('Future fixture','2099-01-01T09:00:00Z','2099-01-01T11:00:00Z'),record('Past fixture','2000-01-01T09:00:00Z','2000-01-01T11:00:00Z'),record('Draft fixture','2099-01-01T09:00:00Z','2099-01-01T11:00:00Z',false)]}));
 await page.goto('/events.html');
 await expect(page.locator('#programme-list')).toContainText('Future fixture');
 await expect(page.locator('#programme-list article')).toHaveCount(1);
 await page.getByRole('button',{name:'Past',exact:true}).click();
 await expect(page.locator('#programme-list')).toContainText('Past fixture');
 await page.getByRole('button',{name:'All programmes'}).click();
 await expect(page.locator('#programme-list article')).toHaveCount(2);
 await expect(page.locator('#programme-list')).not.toContainText('Draft fixture');
});

test('media search and format filters exclude drafts and unsafe URLs',async({page})=>{
 const record=(title,format,published=true,url='https://example.com/resource')=>({title,format,published,url,description:'Test fixture'});
 await page.route('**/data/media-resources.json',route=>route.fulfill({json:[record('Prayer video','video'),record('Faith sermon','audio'),record('Draft fixture','audio',false),record('Unsafe fixture','audio',true,'javascript:alert(1)')]}));
 await page.goto('/media.html');
 await expect(page.locator('#media-library article')).toHaveCount(2);
 await page.getByRole('button',{name:'Sermons',exact:true}).click();
 await expect(page.locator('#media-library article')).toHaveCount(1);
 await expect(page.locator('#media-library')).toContainText('Faith sermon');
 await page.getByLabel('Search resources').fill('unmatched');
 await expect(page.locator('#media-library article')).toHaveCount(0);
 await expect(page.locator('#media-status')).toContainText('No published resources');
});

test('contact page protects personal information and supports keyboard FAQ navigation',async({page})=>{
 await page.route('**/public/enquiries',route=>route.fulfill({json:{available:false}}));
 await page.goto('/contact.html');
 await expect(page.locator('#enquiry-form button[type=submit]')).toBeDisabled();
 await expect(page.locator('main h1')).toHaveText('Get in Touch');
 await expect(page.locator('#enquiry-form')).toHaveCount(1);
 await expect(page.locator('main iframe')).toHaveCount(0);
 const question=page.getByText('When should I arrive for service?',{exact:true});
 await question.focus();
 await page.keyboard.press('Enter');
 await expect(page.locator('.contact-faq details').first()).toHaveAttribute('open','');
 await expect(page.getByRole('link',{name:'Get directions'})).toHaveAttribute('href',/^https:\/\/www\.google\.com\/maps\/search\//);
 await page.getByRole('link',{name:'Explore Ministries',exact:true}).click();
 await expect(page).toHaveURL(/ministries\.html$/);
});

test('sitemap and page metadata describe the same six public destinations', async ({ page }) => {
 const base = 'https://ebbykay.github.io/gracehillassembly/';
 const expected = pages.map(name => base + (name === 'index' ? '' : name + '.html'));
 const response = await page.request.get('/sitemap.xml');
 expect(response.ok()).toBeTruthy();
 const urls = await page.evaluate(xml => {
  const root = new DOMParser().parseFromString(xml, 'application/xml').documentElement;
  if (root.localName !== 'urlset' || root.namespaceURI !== 'http://www.sitemaps.org/schemas/sitemap/0.9') return [];
  return [...root.querySelectorAll('url > loc')].map(node => node.textContent);
 }, await response.text());
 expect(urls.sort()).toEqual([...expected].sort());
 const descriptions = new Set();
 const titles = new Set();
 for (const [index, name] of pages.entries()) {
  await page.goto('/' + name + '.html', { waitUntil: 'domcontentloaded' });
  const canonical = page.locator('head link[rel~="canonical"]');
  await expect(canonical).toHaveCount(1);
  await expect(canonical).toHaveAttribute('href', expected[index]);
  const description = page.locator('head meta[name="description"]');
  await expect(description).toHaveCount(1);
  await expect(description).toHaveAttribute('content', /\S/);
  descriptions.add((await description.getAttribute('content')).trim());
  titles.add((await page.title()).trim());
 }
 expect(descriptions.size).toBe(pages.length);
 expect(titles.has('')).toBe(false);
 expect(titles.size).toBe(pages.length);
});

test('online worship platform links are available',async({page})=>{await page.goto('/media.html');for(const name of ['YouTube Live','Facebook Live','TikTok Live','Instagram Live'])await expect(page.locator('#live-service').getByRole('link',{name})).toHaveAttribute('href',/^https:\/\//);});

test('campus ministry belongs to outreach',async({page})=>{await page.goto('/ministries.html');await expect(page.locator('#outreach').getByRole('heading',{name:'Campus Ministries'})).toBeVisible();await expect(page.locator('#age-groups').getByRole('heading',{name:'Campus Ministries'})).toHaveCount(0);});

test('enquiry form submits only after delivery is configured',async({page})=>{
 let submitted;
 await page.route('**/public/enquiries',async route=>{
  if(route.request().method()==='POST'){submitted=route.request().postDataJSON();await route.fulfill({status:202,json:{reference:'fixture-reference',receiptAccepted:true}});}
  else await route.fulfill({json:{available:true}});
 });
 await page.goto('/contact.html');
 await expect(page.locator('#enquiry-form button[type=submit]')).toBeEnabled();
 await page.locator('#enquiry-name').fill('Synthetic Visitor');
 await page.locator('#enquiry-email').fill('visitor@example.com');
 await page.locator('#enquiry-message').fill('Test enquiry');
 await page.locator('input[name=consent]').check();
 await page.locator('#enquiry-form button[type=submit]').click();
 await expect(page.locator('#enquiry-status')).toContainText('fixture-reference');
 expect(submitted).toMatchObject({email:'visitor@example.com',consent:true,message:'Test enquiry'});
});

test('service teams reflect four church departments',async({page})=>{await page.goto('/ministries.html');await expect(page.locator('#service-teams h3')).toHaveText(['Administration','Media and Tech','Protocol','Finance']);await page.goto('/contact.html');await expect(page.getByRole('heading',{name:'Prayer and pastoral care'})).toHaveCount(0);});
