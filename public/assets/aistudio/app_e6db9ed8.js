(function() {
  const btnAbrir = document.getElementById('abrirSefaz');
  const btnCarregarUltima = document.getElementById('carregarUltima');
  const btnHistorico = document.getElementById('listarHistorico');
  const btnExportar = document.getElementById('exportarDados');
  const inputFile = document.getElementById('inputFile');
  const statusDiv = document.getElementById('status');
  const metadataDiv = document.getElementById('metadata');
  const resultadoDiv = document.getElementById('resultado');
  const historicoDiv = document.getElementById('historico');

  // Abre site da SEFAZ
  btnAbrir.addEventListener('click', () => {
    window.open('https://www.sefaz.go.gov.br/nfce/consulta', '_blank');
  });

  // Carrega a última compra
  btnCarregarUltima.addEventListener('click', async () => {
    btnCarregarUltima.disabled = true;
    statusDiv.textContent = '⏳ Buscando última compra...';
    metadataDiv.innerHTML = '';
    resultadoDiv.innerHTML = '';
    try {
      const resp = await fetch('/ultima-compra');
      if (!resp.ok) throw new Error('Erro ao buscar');
      const compra = await resp.json();
      if (!compra) {
        statusDiv.textContent = '⚠️ Nenhuma compra registrada ainda.';
        return;
      }
      mostrarCompra(compra);
      statusDiv.textContent = '✅ Última compra carregada.';
    } catch (err) {
      statusDiv.innerHTML = `<span style="color:red;">❌ ${err.message}</span>`;
    } finally {
      btnCarregarUltima.disabled = false;
    }
  });

  // Lista histórico de compras
  btnHistorico.addEventListener('click', async () => {
    btnHistorico.disabled = true;
    historicoDiv.innerHTML = '⏳ Carregando histórico...';
    try {
      const resp = await fetch('/compras');
      const compras = await resp.json();
      renderHistorico(compras);
    } catch (err) {
      historicoDiv.innerHTML = `<span style="color:red;">❌ ${err.message}</span>`;
    } finally {
      btnHistorico.disabled = false;
    }
  });

  // Exportar dados
  btnExportar.addEventListener('click', async () => {
    btnExportar.disabled = true;
    statusDiv.textContent = '⏳ Preparando download...';
    try {
      const resp = await fetch('/compras');
      const compras = await resp.json();
      if (compras.length === 0) {
        statusDiv.textContent = '⚠️ Nenhuma compra para exportar.';
        return;
      }
      const blob = new Blob([JSON.stringify({ compras }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nfc-e_export_${new Date().toISOString().slice(0,10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      statusDiv.textContent = `✅ ${compras.length} compras exportadas.`;
    } catch (err) {
      statusDiv.innerHTML = `<span style="color:red;">❌ ${err.message}</span>`;
    } finally {
      btnExportar.disabled = false;
    }
  });

  // Importar dados (gatilho pelo input file)
  inputFile.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    statusDiv.textContent = '⏳ Importando dados...';
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (!data.compras || !Array.isArray(data.compras)) {
        throw new Error('Arquivo inválido: esperado { "compras": [...] }');
      }
      const resp = await fetch('/importar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ compras: data.compras })
      });
      if (!resp.ok) throw new Error('Erro ao importar');
      const resultado = await resp.json();
      statusDiv.textContent = `✅ ${resultado.adicionadas} compras importadas com sucesso!`;
      // Atualiza histórico imediatamente
      const respCompras = await fetch('/compras');
      const compras = await respCompras.json();
      renderHistorico(compras);
    } catch (err) {
      statusDiv.innerHTML = `<span style="color:red;">❌ ${err.message}</span>`;
    } finally {
      inputFile.value = ''; // limpa para permitir reimportar o mesmo arquivo
    }
  });

  function mostrarCompra(compra) {
    let metaHtml = '<strong>📋 Dados da Nota</strong><br>';
    if (compra.mercado) metaHtml += `<strong>Mercado:</strong> ${compra.mercado}<br>`;
    if (compra.numero) metaHtml += `<strong>Nº Nota:</strong> ${compra.numero}<br>`;
    if (compra.dataHora) metaHtml += `<strong>Emissão:</strong> ${compra.dataHora}<br>`;
    if (compra.chave) metaHtml += `<strong>Chave:</strong> <span class="chave">${compra.chave}</span><br>`;
    metaHtml += `<div class="total">💰 Total da compra: R$ ${compra.total}</div>`;
    metadataDiv.innerHTML = metaHtml;

    let tabela = '<table><thead><tr><th>Produto</th><th>Qtd</th><th>Valor Unit.</th></tr></thead><tbody>';
    compra.itens.forEach(item => {
      tabela += `<tr><td>${item.nome}</td><td>${item.quantidade}</td><td>${item.valor}</td></tr>`;
    });
    tabela += '</tbody></table>';
    resultadoDiv.innerHTML = tabela;
  }

  function renderHistorico(compras) {
    if (compras.length === 0) {
      historicoDiv.innerHTML = '<p>Nenhuma compra registrada.</p>';
      return;
    }
    let html = '<h2>Histórico de Compras</h2>';
    compras.forEach(c => {
      html += `
        <div class="compra-card" data-id="${c.id}">
          <strong>${c.mercado}</strong><br>
          Data: ${c.dataHora} | Nº ${c.numero}<br>
          Total: R$ ${c.total} | Itens: ${c.itens.length}
        </div>
      `;
    });
    historicoDiv.innerHTML = html;
    document.querySelectorAll('.compra-card').forEach(card => {
      card.addEventListener('click', () => {
        const id = parseInt(card.dataset.id);
        const compra = compras.find(c => c.id === id);
        if (compra) mostrarCompra(compra);
      });
    });
  }

})();