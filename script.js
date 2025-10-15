
// Frontend logic: builds JSON identical to your VBA structure and posts to send_invoice.php
document.addEventListener('DOMContentLoaded', ()=>{
  const itemsBody = document.getElementById('itemsBody');
  const addItemBtn = document.getElementById('addItemBtn');
  const genJsonBtn = document.getElementById('genJsonBtn');
  const sendBtn = document.getElementById('sendBtn');
  const jsonPreview = document.getElementById('jsonPreview');
  const fbrResponse = document.getElementById('fbrResponse');
  const envSelect = document.getElementById('env');
  const tokenInput = document.getElementById('token');
  const irnBlock = document.getElementById('irnBlock');
  const irnVal = document.getElementById('irnVal');
  const qrImg = document.getElementById('qrImg');
  const mockBtn = document.getElementById('mockBtn');

  function newRow() {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="idx"></td>
      <td><input data-field="hsCode" /></td>
      <td><input data-field="productDescription" /></td>
      <td><input data-field="rate" /></td>
      <td><input data-field="uoM" /></td>
      <td><input data-field="quantity" type="number" value="1" /></td>
      <td><input data-field="totalValues" type="number" value="0" /></td>
      <td><button class="remove">Remove</button></td>
    `;
    tr.querySelector('.remove').addEventListener('click', ()=>{ tr.remove(); refreshIdx(); });
    return tr;
  }

  function refreshIdx() {
    [...itemsBody.querySelectorAll('tr')].forEach((tr,i)=> tr.querySelector('.idx').textContent = i+1 );
  }

  addItemBtn.addEventListener('click', ()=>{ itemsBody.appendChild(newRow()); refreshIdx(); });
  // initial row
  itemsBody.appendChild(newRow());
  refreshIdx();

  function collectItems() {
    const arr = [];
    [...itemsBody.querySelectorAll('tr')].forEach(tr=>{
      const get = (f)=> (tr.querySelector('[data-field="'+f+'"]')||{value:''}).value;
      arr.push({
        hsCode: get('hsCode'),
        productDescription: get('productDescription'),
        rate: get('rate'),
        uoM: get('uoM'),
        quantity: Number(get('quantity'))||0,
        totalValues: Number(get('totalValues'))||0,
        valueSalesExcludingST: 0,
        fixedNotifiedValueOrRetailPrice: 0,
        salesTaxApplicable: 0,
        salesTaxWithheldAtSource: 0,
        extraTax: '',
        furtherTax: 0,
        sroScheduleNo: '',
        fedPayable: 0,
        discount: 0,
        saleType: '',
        sroItemSerialNo: ''
      });
    });
    return arr;
  }

  function buildBody() {
    const body = {
      invoiceType: document.getElementById('invoiceType').value || '',
      invoiceDate: document.getElementById('invoiceDate').value || new Date().toISOString().slice(0,10),
      sellerNTNCNIC: document.getElementById('sellerNTNCNIC').value || '',
      sellerBusinessName: document.getElementById('sellerBusinessName').value || '',
      sellerProvince: document.getElementById('sellerProvince').value || '',
      sellerAddress: document.getElementById('sellerAddress').value || '',
      buyerNTNCNIC: document.getElementById('buyerNTNCNIC').value || '',
      buyerBusinessName: document.getElementById('buyerBusinessName').value || '',
      buyerProvince: document.getElementById('buyerProvince').value || '',
      buyerAddress: document.getElementById('buyerAddress').value || '',
      buyerRegistrationType: '',
      invoiceRefNo: document.getElementById('invoiceRefNo').value || '',
      items: collectItems()
    };
    return body;
  }

  genJsonBtn.addEventListener('click', ()=>{
    const b = buildBody();
    jsonPreview.textContent = JSON.stringify(b, null, 2);
  });

  mockBtn.addEventListener('click', ()=>{
    fbrResponse.textContent = JSON.stringify({status:'MOCK','message':'Demo response - no real call'}, null, 2);
  });

  sendBtn.addEventListener('click', async ()=>{
    const token = tokenInput.value.trim();
    const env = envSelect.value;
    const payload = buildBody();
    // Send to server-side PHP which will use server token if configured. We include client token only for testing.
    try {
      fbrResponse.textContent = 'Sending...';
      const res = await fetch('send_invoice.php', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ token: token, env: env, invoice: payload, items: payload.items })
      });
      const text = await res.text();
      fbrResponse.textContent = text;
      try {
        const parsed = JSON.parse(text);
        const invoiceNumber = parsed.invoiceNumber || parsed.IRN || (parsed.data && parsed.data.invoiceNumber) || '';
        if(invoiceNumber) {
          irnBlock.style.display = 'block';
          irnVal.textContent = invoiceNumber;
          qrImg.src = 'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=' + encodeURIComponent(invoiceNumber);
        }
      } catch(e){ /* not JSON */ }
    } catch(err) {
      fbrResponse.textContent = 'Error: ' + err.message;
    }
  });

});
