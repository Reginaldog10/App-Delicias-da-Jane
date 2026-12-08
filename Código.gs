/**
 * DELÍCIAS DA JANE — TRECHOS CORRIGIDOS PARA O GOOGLE APPS SCRIPT (Código.gs)
 * -------------------------------------------------------------------------
 * Substitua as funções correspondentes no seu projeto do Google Apps Script
 * e gere uma NOVA IMPLANTAÇÃO (Implantar -> Gerenciar implantações -> Editar -> Nova versão).
 */

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents || '{}');
    var action = String(payload.action || '').trim();
    var dados = payload.dados || {};

    // Exemplo de validação de PIN para rotas administrativas
    if (action !== 'criarPedido') {
      if (!validarPinAdmin(payload.pin)) {
        return jsonResponse({ status: 'erro', mensagem: 'PIN inválido.' });
      }
    }

    switch (action) {
      case 'atualizarStatusPedido': {
        var idPedido = String(
          payload.idPedido ||
            payload.id ||
            payload.ID_Pedido ||
            dados.idPedido ||
            dados.ID_Pedido ||
            dados.id ||
            ''
        ).trim();
        var novoStatus = String(
          payload.novoStatus ||
            payload.status ||
            dados.novoStatus ||
            dados.status ||
            dados.Status ||
            ''
        ).trim();
        return jsonResponse(atualizarStatusPedido(idPedido, novoStatus));
      }

      case 'salvarCupom':
        return jsonResponse(salvarCupom(dados));

      case 'excluirCupom': {
        var codigo = String(
          payload.codigo ||
            payload.id ||
            payload.Codigo_Cupom ||
            dados.codigo ||
            dados.Codigo_Cupom ||
            dados.Codigo ||
            dados.idCupom ||
            dados.ID_Cupom ||
            ''
        ).trim();
        return jsonResponse(excluirLinhaPorId('Cupons', 'Codigo_Cupom', codigo));
      }

      case 'excluirProduto': {
        var idProduto = String(
          payload.id || payload.idProduto || dados.id || dados.idProduto || dados.ID_Produto || ''
        ).trim();
        return jsonResponse(excluirLinhaPorId('Produtos', 'ID_Produto', idProduto));
      }

      case 'excluirCategoria': {
        var idCategoria = String(
          payload.id || payload.idCategoria || dados.id || dados.idCategoria || dados.ID_Categoria || ''
        ).trim();
        return jsonResponse(excluirLinhaPorId('Categorias', 'ID_Categoria', idCategoria));
      }

      case 'excluirBairro': {
        var idBairro = String(
          payload.id || payload.idBairro || dados.id || dados.idBairro || dados.ID_Bairro || ''
        ).trim();
        return jsonResponse(excluirLinhaPorId('Bairros_Frete', 'ID_Bairro', idBairro));
      }

      default:
        return jsonResponse({ status: 'erro', mensagem: 'Ação desconhecida: ' + action });
    }
  } catch (err) {
    return jsonResponse({ status: 'erro', mensagem: err.message || 'Erro interno no servidor.' });
  }
}

/**
 * Salva ou atualiza um cupom na aba "Cupons".
 * Busca primeiro por dados.codigoOriginal / dados.codigoAntigo (caso o código tenha sido editado)
 * e depois por Codigo_Cupom normalizado (.toUpperCase().trim()).
 */
function salvarCupom(dados) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('Cupons');
  if (!sheet) {
    return { status: 'erro', mensagem: 'Aba "Cupons" não encontrada na planilha.' };
  }

  var values = sheet.getDataRange().getValues();
  if (values.length === 0) {
    return { status: 'erro', mensagem: 'Aba "Cupons" está vazia (sem cabeçalho).' };
  }

  var headers = values[0].map(function (h) {
    return String(h || '').trim();
  });

  var codigoNovo = String(dados.Codigo_Cupom || dados.Codigo || dados.codigo || '')
    .toUpperCase()
    .trim();
  if (!codigoNovo) {
    return { status: 'erro', mensagem: 'Código do cupom é obrigatório.' };
  }

  var codigoOriginal = String(dados.codigoOriginal || dados.codigoAntigo || '')
    .toUpperCase()
    .trim();

  var colCodigoIdx = headers.indexOf('Codigo_Cupom');
  if (colCodigoIdx === -1) colCodigoIdx = headers.indexOf('Codigo');
  if (colCodigoIdx === -1) {
    return { status: 'erro', mensagem: 'Coluna Codigo_Cupom não encontrada na aba Cupons.' };
  }

  var rowIndexFound = -1;

  // 1. Procura primeiro pelo código original (edição com alteração de código)
  if (codigoOriginal) {
    for (var i = 1; i < values.length; i++) {
      var cellVal = String(values[i][colCodigoIdx] || '').toUpperCase().trim();
      if (cellVal === codigoOriginal) {
        rowIndexFound = i + 1;
        break;
      }
    }
  }

  // 2. Se não encontrou pelo original, procura pelo código novo normalizado
  if (rowIndexFound === -1) {
    for (var j = 1; j < values.length; j++) {
      var cellVal2 = String(values[j][colCodigoIdx] || '').toUpperCase().trim();
      if (cellVal2 === codigoNovo) {
        rowIndexFound = j + 1;
        break;
      }
    }
  }

  var rowDataMap = {
    Codigo_Cupom: codigoNovo,
    Codigo: codigoNovo,
    Tipo_Desconto: dados.Tipo_Desconto || dados.Tipo || 'PERCENTUAL',
    Tipo: dados.Tipo_Desconto || dados.Tipo || 'PERCENTUAL',
    Valor_Desconto: Number(dados.Valor_Desconto !== undefined ? dados.Valor_Desconto : dados.Valor || 0),
    Valor: Number(dados.Valor_Desconto !== undefined ? dados.Valor_Desconto : dados.Valor || 0),
    Pedido_Minimo: Number(dados.Pedido_Minimo !== undefined ? dados.Pedido_Minimo : dados.Valor_Minimo || 0),
    Valor_Minimo: Number(dados.Pedido_Minimo !== undefined ? dados.Pedido_Minimo : dados.Valor_Minimo || 0),
    Usos_Maximos: dados.Usos_Maximos !== undefined ? dados.Usos_Maximos : '',
    Usos_Atuais: Number(dados.Usos_Atuais || 0),
    Validade: dados.Validade || '',
    Ativo: dados.Ativo || 'SIM',
  };

  if (rowIndexFound !== -1) {
    // Atualiza apenas as colunas conhecidas preservando outras colunas extras
    for (var c = 0; c < headers.length; c++) {
      var key = headers[c];
      if (Object.prototype.hasOwnProperty.call(rowDataMap, key)) {
        sheet.getRange(rowIndexFound, c + 1).setValue(rowDataMap[key]);
      }
    }
    return { status: 'sucesso', mensagem: 'Cupom atualizado com sucesso!', codigo: codigoNovo };
  }

  // Cria nova linha
  var newRow = headers.map(function (key) {
    return Object.prototype.hasOwnProperty.call(rowDataMap, key) ? rowDataMap[key] : '';
  });
  sheet.appendRow(newRow);
  return { status: 'sucesso', mensagem: 'Cupom criado com sucesso!', codigo: codigoNovo };
}

/**
 * Exclui uma linha da planilha comparando valorId de forma normalizada
 * (trim + lowercase) para evitar falhas por espaços, maiúsculas/minúsculas ou números.
 */
function excluirLinhaPorId(nomeAba, nomeColunaId, valorId) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(nomeAba);
  if (!sheet) {
    return { status: 'erro', mensagem: 'Aba "' + nomeAba + '" não encontrada.' };
  }

  var target = String(valorId || '').trim().toLowerCase();
  if (!target) {
    return {
      status: 'erro',
      mensagem: 'Identificador vazio ao tentar excluir em ' + nomeAba + ' (' + nomeColunaId + ').',
    };
  }

  var values = sheet.getDataRange().getValues();
  if (values.length <= 1) {
    return {
      status: 'erro',
      mensagem:
        'Registro não encontrado em ' + nomeAba + ' (' + nomeColunaId + ' = "' + valorId + '").',
    };
  }

  var headers = values[0].map(function (h) {
    return String(h || '').trim();
  });
  var colIdx = headers.indexOf(nomeColunaId);

  // Fallback para aba Cupons caso a coluna se chame "Codigo" em vez de "Codigo_Cupom"
  if (colIdx === -1 && nomeAba === 'Cupons') {
    colIdx = headers.indexOf('Codigo');
  }

  if (colIdx === -1) {
    return {
      status: 'erro',
      mensagem: 'Coluna "' + nomeColunaId + '" não encontrada na aba "' + nomeAba + '".',
    };
  }

  for (var i = 1; i < values.length; i++) {
    var cellNormalized = String(values[i][colIdx] || '').trim().toLowerCase();
    if (cellNormalized === target) {
      sheet.deleteRow(i + 1);
      return { status: 'sucesso', mensagem: 'Registro excluído com sucesso!' };
    }
  }

  return {
    status: 'erro',
    mensagem:
      'Registro não encontrado em ' + nomeAba + ' (' + nomeColunaId + ' = "' + valorId + '").',
  };
}

/**
 * Atualiza o status de um pedido na aba "Pedidos",
 * comparando ID_Pedido de forma normalizada (trim + lowercase).
 */
function atualizarStatusPedido(idPedido, novoStatus) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('Pedidos');
  if (!sheet) {
    return { status: 'erro', mensagem: 'Aba "Pedidos" não encontrada na planilha.' };
  }

  var id = String(idPedido || '').trim();
  var statusClean = String(novoStatus || '').trim();
  if (!id) {
    return { status: 'erro', mensagem: 'Pedido não encontrado para o ID: "" (ID vazio).' };
  }

  var values = sheet.getDataRange().getValues();
  if (values.length <= 1) {
    return { status: 'erro', mensagem: 'Pedido não encontrado para o ID: "' + id + '".' };
  }

  var headers = values[0].map(function (h) {
    return String(h || '').trim();
  });
  var colIdIdx = headers.indexOf('ID_Pedido');
  var colStatusIdx = headers.indexOf('Status_Pedido');
  if (colStatusIdx === -1) colStatusIdx = headers.indexOf('Status');

  if (colIdIdx === -1 || colStatusIdx === -1) {
    return {
      status: 'erro',
      mensagem: 'Colunas ID_Pedido ou Status_Pedido/Status não encontradas na aba "Pedidos".',
    };
  }

  var targetNorm = id.toLowerCase();
  for (var i = 1; i < values.length; i++) {
    var cellNorm = String(values[i][colIdIdx] || '').trim().toLowerCase();
    if (cellNorm === targetNorm) {
      sheet.getRange(i + 1, colStatusIdx + 1).setValue(statusClean);
      SpreadsheetApp.flush();
      return {
        status: 'sucesso',
        mensagem: 'Status do pedido #' + id + ' atualizado para ' + statusClean + '.',
        idPedido: id,
        novoStatus: statusClean,
      };
    }
  }

  return { status: 'erro', mensagem: 'Pedido não encontrado para o ID: "' + id + '".' };
}
