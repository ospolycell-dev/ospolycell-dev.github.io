// ---------- helpers ----------
function formatDateBRLocal(d = new Date()) {
  const dia = String(d.getDate()).padStart(2,'0');
  const mes = String(d.getMonth()+1).padStart(2,'0');
  const ano = d.getFullYear();
  return `${dia}/${mes}/${ano}`;
}

function formatFileDate(d = new Date()) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2,'0');
  const dd = String(d.getDate()).padStart(2,'0');
  return `${yyyy}${mm}${dd}`;
}

function sanitizeFileName(s) {
  return (s || 'cliente').replace(/[^a-z0-9_\-]/gi,'_');
}

// ---------- logo da pasta local ----------
const LOGO_PATH = "img/LOGO.jpg"; // coloque sua logo dentro da pasta /img

// ---------- gerenciamento de serviços ----------
let servicos = [];
function renderServicos() {
  const tbody = document.querySelector('#tabelaServicos tbody');
  tbody.innerHTML = '';
  servicos.forEach((s, idx)=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${s.nome}</td><td>${s.desc||''}</td><td>R$ ${Number(s.valor||0).toFixed(2)}</td>
                    <td><button data-idx="${idx}" class="rem-servico text-sm text-red-600">Remover</button></td>`;
    tbody.appendChild(tr);
  });
  document.querySelectorAll('.rem-servico').forEach(btn=>{
    btn.addEventListener('click',e=>{
      const i = Number(e.target.dataset.idx);
      servicos.splice(i,1);
      renderServicos();
    });
  });
}
function clearServicos(){ servicos=[]; renderServicos(); }

// ---------- init DOM ----------
document.addEventListener('DOMContentLoaded',()=>{
  const entrada = document.getElementById('dataEntrada');
  const hoje = new Date();
  entrada.value = `${hoje.getFullYear()}-${String(hoje.getMonth()+1).padStart(2,'0')}-${String(hoje.getDate()).padStart(2,'0')}`;

  document.getElementById('btnAddServico').addEventListener('click', ev=>{
    ev.preventDefault();
    const nome = document.getElementById('servicoNome').value.trim();
    const desc = document.getElementById('servicoDesc').value.trim();
    const valor = parseFloat(document.getElementById('servicoValor').value||0);
    if(!nome) return alert('Informe o nome do serviço/peça.');
    servicos.push({nome,desc,valor});
    document.getElementById('servicoNome').value='';
    document.getElementById('servicoDesc').value='';
    document.getElementById('servicoValor').value='';
    renderServicos();
  });

  document.getElementById('btnLimparServicos').addEventListener('click', ev=>{
    ev.preventDefault(); clearServicos();
  });

  document.getElementById('btnGerar').addEventListener('click', gerarPDF);
});

// ---------- geração do PDF ----------
async function gerarPDF(){
  let jsPDFCtor = window.jspdf?.jsPDF || window.jsPDF;
  if(!jsPDFCtor){ alert('jsPDF não encontrado.'); return; }

  const nomeCliente = document.getElementById('nomeCliente').value.trim();
  const telefone = document.getElementById('telefoneCliente').value.trim();
  const email = document.getElementById('emailCliente').value.trim();
  const marca = document.getElementById('marca').value;
  const modelo = document.getElementById('modelo').value.trim();
  const imei = document.getElementById('imei').value.trim();
  const problema = document.getElementById('problema').value.trim();
  const dataEntrada = document.getElementById('dataEntrada').value;
  const dataSaida = document.getElementById('dataSaida').value;
  const garantia = document.getElementById('garantia').value;

  if(!nomeCliente) return alert('Preencha o nome do cliente.');
  if(!telefone) return alert('Preencha o telefone.');

  // ---------- ID da OS crescente ----------
  let lastNumber = parseInt(localStorage.getItem('lastOSNumber')||'0',10);
  lastNumber += 1;
  localStorage.setItem('lastOSNumber', lastNumber);
  const idOs = `PolyCell-OS-${String(lastNumber).padStart(3,'0')}`;
  document.getElementById('idOs').value = idOs;

  // ---------- logo ----------
  let logoData = null;
  try {
    const img = new Image();
    img.src = LOGO_PATH;
    await new Promise(res => { img.onload = res; });
    
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img,0,0);
    logoData = canvas.toDataURL('image/jpeg');
  } catch(e) {
    console.warn("Erro ao carregar logo:", e);
  }

  const whatsappNumber = '5585985905099';
  const whatsappMessage = `Olá, estou entrando em contato sobre a OS ${idOs}`;
  const qrLink = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`;

  let qrDataUrl = null;
  try{ qrDataUrl = await QRCode.toDataURL(qrLink,{width:200,margin:1,color:{dark:'#111827',light:'#FFFFFF'}}); }catch{}

  const pdf = new jsPDFCtor({unit:'pt',format:'a4'});
  const w = pdf.internal.pageSize.getWidth();
  const margin = 40;
  let y = 40;

  // ---------- topo com logo ----------
  pdf.setFillColor('#374151');
  pdf.rect(0,0,w,72,'F');
  if(logoData){
    try { pdf.addImage(logoData,'JPEG',margin,10,60,60); } catch{}
  }
  pdf.setFontSize(18); pdf.setTextColor('#fff'); pdf.setFont('helvetica','bold');
  pdf.text('ORDEM DE SERVIÇO', w/2,46,{align:'center'});
  y = 92;

  // ---------- ID e data ----------
  pdf.setFontSize(10); 
  pdf.setTextColor('#374151');
  pdf.text(`ID: ${idOs}`, margin, y);

  // Data de emissão
  const hoje = new Date();
  const dataLocal = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  pdf.text(`Emitido: ${formatDateBRLocal(dataLocal)}`, w - margin, y, { align: 'right' });
  y += 18;

  // ---------- Cliente ----------
  pdf.setDrawColor('#d1d5db'); pdf.setFillColor('#f8fafc');
  pdf.rect(margin,y,w-margin*2,56,'F');
  pdf.setFont('helvetica','bold'); pdf.setFontSize(11); pdf.setTextColor('#111827');
  pdf.text('Cliente', margin+8, y+16);
  pdf.setFont('helvetica','normal');
  pdf.text(`${nomeCliente} — Tel: ${telefone}`, margin+8, y+32);
  if(email) pdf.text(email, margin+8, y+46);
  y += 70;

  // ---------- Aparelho ----------
  pdf.setFillColor('#ffffff');
  pdf.rect(margin,y,w-margin*2,88,'F');
  pdf.setFont('helvetica','bold'); pdf.text('Aparelho', margin+8, y+16);
  pdf.setFont('helvetica','normal');
  pdf.text(`Marca: ${marca||'-'}`, margin+8, y+32);
  pdf.text(`Modelo: ${modelo||'-'}`, margin+180, y+32);
  pdf.text(`IMEI: ${imei||'-'}`, margin+8, y+48);
  const probWidth = w-margin*2-16;
  const problemaLines = pdf.splitTextToSize(problema||'-', probWidth);
  pdf.text('Problema:', margin+8, y+68);
  pdf.text(problemaLines, margin+8, y+84);
  y += 88 + (problemaLines.length>1 ? problemaLines.length*12 : 0);

  // ---------- Datas/Garantia ----------
  pdf.setFillColor('#f8fafc');
  pdf.rect(margin,y,w-margin*2,48,'F');
  pdf.setFont('helvetica','bold'); pdf.text('Entrada:', margin+8, y+16);
  pdf.setFont('helvetica','normal');

  // Correção da data de entrada
  if(dataEntrada){
    const parts = dataEntrada.split('-');
    const dataEntradaLocal = new Date(parts[0], parts[1]-1, parts[2]);
    pdf.text(formatDateBRLocal(dataEntradaLocal), margin+70, y+16);
  } else {
    pdf.text('-', margin+70, y+16);
  }

  pdf.setFont('helvetica','bold'); pdf.text('Saída Prevista:', margin+200, y+16);
  pdf.setFont('helvetica','normal');
  if(dataSaida){
    const parts = dataSaida.split('-');
    const dataSaidaLocal = new Date(parts[0], parts[1]-1, parts[2]);
    pdf.text(formatDateBRLocal(dataSaidaLocal), margin+300, y+16);
  } else {
    pdf.text('-', margin+300, y+16);
  }

  pdf.setFont('helvetica','bold'); pdf.text('Garantia:', margin+8, y+36);
  pdf.setFont('helvetica','normal'); pdf.text(garantia||'-', margin+70, y+36);
  y += 64;

  // ---------- tabela serviços ----------
  const servRows = servicos.map(s=>[s.nome,s.desc||'-',`R$ ${Number(s.valor||0).toFixed(2)}`]);
  const total = servicos.reduce((acc,cur)=>acc+(Number(cur.valor)||0),0);

  if(servRows.length===0){
    pdf.setFontSize(10); pdf.text('Nenhum serviço/peça adicionado.', margin+8, y);
    y+=18;
  } else {
    pdf.autoTable({startY:y,head:[['Serviço/Peça','Descrição','Valor (R$)']],body:servRows,
                   styles:{font:'helvetica',fontSize:10},headStyles:{fillColor:'#e5e7eb',textColor:'#111827'},
                   margin:{left:margin,right:margin}});
    y = pdf.lastAutoTable.finalY+8;
  }

  // ---------- total ----------
  pdf.setFont('helvetica','bold');
  pdf.text('Total:', w-margin-120, y+6);
  pdf.text(`R$ ${Number(total).toFixed(2)}`, w-margin-40, y+6);
  y += 36;

  // ---------- QR Code ----------
  const qrSize = 110;
  if(qrDataUrl){
    try{ pdf.addImage(qrDataUrl,'PNG',w-margin-qrSize,y,qrSize,qrSize); }catch{}
  }

  const linkY = y+qrSize+14;
  pdf.setFont('helvetica','normal'); pdf.setFontSize(10);
  pdf.text('Fale com a loja pelo WhatsApp escaneando o QR code ou acessando:', margin+8, linkY);
  pdf.setTextColor('#6b7280');
  pdf.text(qrLink, margin+8, linkY+15);
  pdf.setTextColor('#111827');

  const sigY = linkY+40;
  const sigW = 220;
  pdf.setLineWidth(0.6);
  pdf.line(margin,sigY,margin+sigW,sigY);
  pdf.line(w/2+20,sigY,w/2+20+sigW,sigY);
  pdf.setFontSize(11);
  pdf.text('Assinatura do Cliente', margin+8, sigY+16);
  pdf.text('Assinatura da Loja', w/2+28, sigY+16);

  pdf.setFontSize(9); pdf.setTextColor('#6b7280');
  pdf.text('Observações: A loja não se responsabiliza por dados não salvos. Prazo de avaliação pode variar conforme peça/serviço.', margin, sigY+48,{maxWidth:w-margin*2});

  const fileName = `OS_${sanitizeFileName(nomeCliente)}_${formatFileDate(dataLocal)}.pdf`;
  pdf.save(fileName);

  alert(`PDF gerado e baixado. ID da OS: ${idOs}\nQR link: ${qrLink}`);
}
