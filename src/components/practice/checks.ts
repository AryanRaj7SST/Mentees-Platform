// The snippets run in order inside a fresh sandbox, never in the app window.
// Each returns a boolean for a single observable behavior.
export type Check = [name: string, script: string];
export const domChecks: Record<string, Check[]> = {
  'dom-1': [
    ['One click shows 1', "click('#count-btn'); return text('#count')==='1'"],
    ['Ten clicks show 10', "for(let i=1;i<10;i++) click('#count-btn'); return text('#count')==='10'"],
  ],
  'dom-2': [
    ['Mirror typed text', "input('#text-input','Hello'); return text('#preview')==='Hello'"],
    ['Clear the preview', "input('#text-input',''); return !text('#preview')"],
  ],
  'dom-3': [
    ['Hide the box', "click('#toggle-btn'); return !visible('#box')"],
    ['Show it again', "click('#toggle-btn'); return visible('#box')"],
  ],
  'dom-4': [
    [
      'Set a background color',
      "click('#color-btn'); return style('#color-box').backgroundColor.startsWith('rgb(')",
    ],
    [
      'Generate another color',
      "const colors=new Set(); for(let i=0;i<8;i++){click('#color-btn'); colors.add(style('#color-box').backgroundColor);} return colors.size>1",
    ],
  ],
  'dom-5': [
    [
      'Trim and append a name',
      "input('#name-input','  Sam  '); click('#add-name-btn'); return text('#name-list li')==='Sam' && one('#name-input').value===''",
    ],
    [
      'Ignore whitespace',
      "input('#name-input','  '); click('#add-name-btn'); return all('#name-list li').length===1",
    ],
  ],
  'dom-6': [
    ['Disable the button', "click('#disable-btn'); return one('#disable-btn').disabled"],
    ['Change the label', "return text('#disable-btn')!== 'Click Once'"],
  ],
  'dom-7': [
    ['Start hidden', "return !visible('#my-img')"],
    ['Reveal the image', "click('#show-img-btn'); return visible('#my-img')"],
  ],
  'dom-8': [
    [
      'Mark only the second task',
      "click('li:nth-child(2)'); return all('li.done').length===1 && !!one('li.done:nth-child(2)')",
    ],
    ['Undo completion', "click('li:nth-child(2)'); return !one('.done')"],
  ],
  'dom-9': [
    ['Count both items', "click('#count-items-btn'); return text('#output').includes('2')"],
    [
      'Recount after an addition',
      "one('#items').append(document.createElement('li')); click('#count-items-btn'); return text('#output').includes('3')",
    ],
  ],
  'dom-10': [
    ['Start with Hello', "return text('#title')==='Hello'"],
    [
      'Replace the greeting',
      "click('#change-title-btn'); return !!text('#title') && text('#title')!=='Hello'",
    ],
  ],
  'dom-11': [
    ['Activate a box', "click('.box'); return !!one('.box.active')"],
    [
      'Move the highlight',
      "click('.box:last-child'); return !!one('.active:last-child') && all('.active').length===1",
    ],
  ],
  'dom-12': [
    ['Count spaces too', "input('#char-input','a b'); return text('#char-count')==='3'"],
    ['Update after deletion', "input('#char-input','a'); return text('#char-count')==='1'"],
  ],
  'dom-13': [
    ['Append an image with a source', "click('#add-img-btn'); return !!one('#img-container img').src"],
    [
      'Keep all three images',
      "click('#add-img-btn'); click('#add-img-btn'); return all('#img-container img').length===3",
    ],
  ],
  'dom-14': [
    ['Keep the box on a single click', "click('#removable'); return !!one('#removable')"],
    ['Remove on double click', "fire('#removable','dblclick'); return !one('#removable')"],
  ],
  'dom-15': [
    [
      'Convert mixed case',
      "input('#cap-input','Hi 1'); click('#cap-btn'); return one('#cap-input').value==='HI 1'",
    ],
    [
      'Convert new input',
      "input('#cap-input','cat'); click('#cap-btn'); return one('#cap-input').value==='CAT'",
    ],
  ],
  'dom-16': [
    [
      'Reveal and relabel',
      "click('#toggle-pass'); return one('#pass').type==='text' && text('#toggle-pass')!=='Show'",
    ],
    [
      'Restore masking',
      "click('#toggle-pass'); return one('#pass').type==='password' && text('#toggle-pass')==='Show'",
    ],
  ],
  'dom-17': [
    ['Start at 1', "click('#num-btn'); return text('#num-list li')==='1'"],
    [
      'Append consecutive numbers',
      "click('#num-btn'); click('#num-btn'); return all('#num-list li').map(n=>n.textContent).join(',')==='1,2,3'",
    ],
  ],
  'dom-18': [
    [
      'Display the current year',
      "click('#set-year'); return text('#year').includes(new Date().getFullYear())",
    ],
    [
      'Replace stale content',
      "one('#year').textContent='old'; click('#set-year'); return !text('#year').includes('old') && text('#year').includes(new Date().getFullYear())",
    ],
  ],
  'dom-19': [
    [
      'Zoom by 2 pixels',
      "const n=parseFloat(style('#text').fontSize); click('#zoom-btn'); return parseFloat(style('#text').fontSize)===n+2",
    ],
    [
      'Increase again',
      "const n=parseFloat(style('#text').fontSize); click('#zoom-btn'); return parseFloat(style('#text').fontSize)===n+2",
    ],
  ],
  'dom-20': [
    [
      'Copy the source box',
      "click('#source'); return style('#clone-container div').backgroundColor===style('#source').backgroundColor",
    ],
    ['Append another copy', "click('#source'); return one('#clone-container').children.length===2"],
  ],
  'dom-21': [
    [
      'Switch to Profile',
      "click('.tab:nth-child(2)'); return visible('#profile') && !visible('#home') && !visible('#settings')",
    ],
    [
      'Update ARIA selection',
      "click('.tab:last-child'); return visible('#settings') && one('.tab:last-child').ariaSelected==='true' && all('[aria-selected=true]').length===1",
    ],
  ],
  'dom-22': [
    ['Open the modal', "click('#open-modal'); return document.body.innerText.trim()!=='Open Modal'"],
    ['Dismiss with Escape', "key(document,'Escape'); return document.body.innerText.trim()==='Open Modal'"],
  ],
  'dom-23': [
    ['Enable editing', "fire('li','dblclick'); return one('li').isContentEditable"],
    [
      'Save on Enter',
      "one('li').textContent='Changed'; key(one('li'),'Enter'); return !one('li').isContentEditable && text('li')==='Changed'",
    ],
  ],
  'dom-24': [
    [
      'Increment and lock briefly',
      "click('#inc'); click('#inc'); return text('#val')==='1' && one('#inc').disabled",
    ],
    [
      'Unlock and decrement',
      "await wait(600); click('#dec'); return !one('#inc').disabled && text('#val')==='0' && one('#dec').disabled",
    ],
  ],
  'dom-25': [
    [
      'Sort age ascending',
      "click('[data-col=age]'); return text('#tbody td')==='Bob' && text('#tbody tr:last-child td')==='Alice'",
    ],
    [
      'Reverse the order',
      "click('[data-col=age]'); return text('#tbody td')==='Alice' && text('#tbody tr:last-child td')==='Bob'",
    ],
  ],
  'dom-26': [
    [
      'Highlight invalid fields',
      "input('#email','bad'); input('#pw','12'); fire('#form','submit'); return all('input.invalid').length===2",
    ],
    [
      'Clear errors after correction',
      "input('#email','a@b.co'); input('#pw','123456'); fire('#form','submit'); return !one('.invalid')",
    ],
  ],
  'dom-27': [
    [
      'Show the halfway count',
      "input('#ta','a'.repeat(100)); return text('#count').replaceAll(' ','')==='100/200'",
    ],
    [
      'Fill the bar at 200',
      "input('#ta','a'.repeat(200)); await wait(200); return one('#fill').offsetWidth===one('#bar').offsetWidth",
    ],
  ],
  'dom-28': [
    ['Switch to dark and save', "click('#theme'); return !!one('body.dark') && localStorage.length>0"],
    [
      'Switch back and update storage',
      "const prev=localStorage.getItem(localStorage.key(0)); click('#theme'); return !one('body.dark') && prev!==localStorage.getItem(localStorage.key(0))",
    ],
  ],
  'dom-29': [
    ['Preview a selected file', "await chooseFile('red'); return !!one('#preview img').src"],
    [
      'Replace the first preview',
      "const prev=one('#preview img').src; await chooseFile('blue'); return all('#preview img').length===1 && one('#preview img').src!==prev",
    ],
  ],
  'dom-30': [
    ['Focus with Ctrl+K', "key(document,'k',{ctrlKey:true}); return document.activeElement===one('#search')"],
    [
      'Focus with Command+K',
      "one('#search').blur(); key(document,'k',{metaKey:true}); return document.activeElement===one('#search')",
    ],
  ],
  'dom-31': [
    ['Start ticking', "click('#start'); await wait(1150); return text('#clock')!=='00:00:00'"],
    ['Stop ticking', "click('#stop'); const v=text('#clock'); await wait(1150); return v===text('#clock')"],
  ],
  'dom-32': [
    ['Populate cities for India', "input('#country','in','change'); return all('#city option').length>1"],
    [
      'Replace cities for Japan',
      "const v=text('#city'); input('#country','jp','change'); return v!==text('#city') && all('#city option').length>1",
    ],
  ],
  'dom-33': [
    [
      'Open the full image',
      "click('.thumb'); return all('img').some(i=>i.src===one('.thumb').dataset.full && i.getClientRects().length>0)",
    ],
    [
      'Dismiss with Escape',
      "key(document,'Escape'); return !all('img').some(i=>i.src===one('.thumb').dataset.full && i.getClientRects().length>0)",
    ],
  ],
  'dom-34': [
    [
      'Read padding and background',
      "click('#read'); return text('#out').includes('10') && text('#out').includes(style('#box').backgroundColor)",
    ],
    [
      'Read updated dimensions',
      "one('#box').style.width='207px'; click('#read'); return ['207','227'].some(v=>text('#out').includes(v))",
    ],
  ],
  'dom-35': [
    ['Clone the item', "click('#clone'); return all('.item').length===2"],
    [
      'Attach the click handler',
      "click('.item:last-child'); return window.lastAlert===text('.item:last-child')",
    ],
  ],
  'dom-36': [
    [
      'Render the product title',
      "input('#title','Pen'); input('#price','12'); click('#add'); return text('#container .card-title')==='Pen'",
    ],
    ['Render its price', "return text('#container .card-price').includes('12')"],
  ],
  'dom-37': [
    ['Filter section A', "input('#search','lic'); return visible('#a li') && !visible('#a li:last-child')"],
    ['Leave other lists visible', "return visible('#b li') && visible('#c li')"],
  ],
  'dom-38': [
    ['Drag the last item to the top', "drag(); return text('li')==='Three'"],
    ['Keep all items in order', "return all('li').map(n=>n.textContent).join(',')==='Three,One,Two'"],
  ],
  'dom-39': [
    [
      'Reveal and set aria-pressed',
      "click('#toggle'); return one('#pw').type==='text' && one('#toggle').ariaPressed==='true'",
    ],
    [
      'Hide and reset aria-pressed',
      "click('#toggle'); return one('#pw').type==='password' && one('#toggle').ariaPressed==='false'",
    ],
  ],
  'dom-40': [
    [
      'Count down from two',
      "input('#sec','2'); click('#start'); await wait(1150); return text('#display').includes('1')",
    ],
    ['Reset the timer', "click('#reset'); await wait(1100); return ['', '0'].includes(text('#display'))"],
  ],
  'dom-41': [
    [
      'Expand the first panel',
      "click('.hdr'); return visible('.panel') && one('.hdr').ariaExpanded==='true'",
    ],
    [
      'Keep a single panel open',
      "click('.hdr:nth-of-type(2)'); return !visible('.panel') && all('[aria-expanded=true]').length===1 && one('.hdr:nth-of-type(2)').ariaExpanded==='true'",
    ],
  ],
  'dom-42': [
    ['Label the first visible section', "await wait(250); return /now viewing/i.test(text('#s1'))"],
    [
      'Move the label after scrolling',
      "one('#s3').scrollIntoView(); await wait(350); return /now viewing/i.test(text('#s3')) && !/now viewing/i.test(text('#s1'))",
    ],
  ],
  'dom-43': [
    [
      'Report initial dimensions',
      "await wait(150); return text('#size').includes('150') && text('#size').includes('120')",
    ],
    [
      'React to resizing',
      "one('#box').style.width='212px'; await wait(150); return text('#size').includes('212')",
    ],
  ],
  'dom-44': [
    [
      'Update the accent color',
      "input('#picker','#ff0000'); return style('.accent').color==='rgb(255, 0, 0)'",
    ],
    ['Apply a second choice', "input('#picker','#00ff00'); return style('.accent').color==='rgb(0, 255, 0)'"],
  ],
  'dom-45': [
    ['Highlight both matches', "input('#q','JavaScript'); return all('#para mark').length===2"],
    [
      'Remove highlights when cleared',
      "input('#q',''); return !one('mark') && text('#para').includes('JavaScript')",
    ],
  ],
  'dom-46': [
    [
      'Describe the focused button',
      "one('.has-tip').focus(); return document.getElementById(one('.has-tip').getAttribute('aria-describedby')).textContent==='Save changes'",
    ],
    [
      'Remove the tooltip on blur',
      "one('.has-tip').blur(); return !one('[aria-describedby]') && !document.body.innerText.includes('Save changes')",
    ],
  ],
  'dom-47': [
    ['Select all boxes', "click('#all'); return all(':checked').length===3"],
    [
      'Invert a mixed selection',
      "click('.chk'); click('#inv'); return all(':checked').length===1 && one('.chk').checked",
    ],
    ['Clear selection', "click('#none'); return !one(':checked')"],
  ],
  'dom-48': [
    [
      'Build a breadcrumb trail',
      "input('#path','/shop/hats'); click('#gen'); return /home.*shop.*hats/is.test(text('#crumbs')) && all('#crumbs a').some(link=>/^shop$/i.test(link.textContent.trim()))",
    ],
    [
      'Navigate to a parent',
      "all('#crumbs a').find(link=>/^shop$/i.test(link.textContent.trim())).click(); return text('#out')==='/shop'",
    ],
  ],
  'dom-49': [
    [
      'Advance the upload',
      "click('#start'); await wait(300); return one('#bar').offsetWidth>0 && one('#bar').offsetWidth<300",
    ],
    ['Cancel the upload', "click('#cancel'); await wait(100); return one('#bar').offsetWidth===0"],
  ],
  'dom-50': [
    ['Log an added task', "click('#add'); await wait(50); return !!one('#todo li') && !!text('#log')"],
    [
      'Log a task attribute change',
      "const v=text('#log'); click('#toggle'); await wait(50); return v!==text('#log')",
    ],
  ],
};
