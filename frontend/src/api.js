const JSON_HEADERS = { 'Content-Type': 'application/json' };

async function request(url, options = {}) {
  const res = await fetch(url, options);
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await res.json()
    : await res.text();
  if (!res.ok) {
    const msg = typeof data === 'object' && data?.error ? data.error : `Erro HTTP ${res.status}`;
    const err = new Error(msg);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  health: () => request('/health'),
  kpis: () => request('/api/kpis'),
  toggleOnboarding: (codigo, concluido) =>
    request(`/api/onboarding/${codigo}`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify({ concluido }),
    }),

  // US01
  tutores: (q = '') => request(`/api/tutores${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  createTutor: (body) =>
    request('/api/tutores', { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify(body) }),
  updateTutor: (id, body) =>
    request(`/api/tutores/${id}`, { method: 'PUT', headers: JSON_HEADERS, body: JSON.stringify(body) }),
  pets: () => request('/api/pets'),
  createPet: (body) =>
    request('/api/pets', { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify(body) }),
  updatePet: (id, body) =>
    request(`/api/pets/${id}`, { method: 'PUT', headers: JSON_HEADERS, body: JSON.stringify(body) }),

  // US02
  veterinarios: () => request('/api/veterinarios'),
  agendamentos: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    ).toString();
    return request(`/api/agendamentos${qs ? `?${qs}` : ''}`);
  },
  createAgendamento: (body) =>
    request('/api/agendamentos', { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify(body) }),
  updateAgendamento: (id, body) =>
    request(`/api/agendamentos/${id}`, { method: 'PUT', headers: JSON_HEADERS, body: JSON.stringify(body) }),

  // US03
  prontuariosByPet: (petId) => request(`/api/pets/${petId}/prontuarios`),
  createProntuario: (petId, body) =>
    request(`/api/pets/${petId}/prontuarios`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify(body),
    }),
  uploadExame: (prontuarioId, file, descricao) => {
    const fd = new FormData();
    fd.append('arquivo', file);
    fd.append('descricao', descricao || '');
    return request(`/api/prontuarios/${prontuarioId}/exames`, { method: 'POST', body: fd });
  },

  // US04
  estoque: () => request('/api/estoque'),
  createEstoque: (body) =>
    request('/api/estoque', { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify(body) }),
  estoqueMovimentacoes: (itemId) => request(`/api/estoque/${itemId}/movimentacoes`),
  movimentarEstoque: (itemId, body) =>
    request(`/api/estoque/${itemId}/movimentacoes`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify(body),
    }),

  // US05
  lembretes: () => request('/api/lembretes'),
  dispararLembretes: (simularFalhaWhatsapp = false) =>
    request('/api/lembretes/disparar', {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({ simular_falha_whatsapp: simularFalhaWhatsapp }),
    }),

  // CR-01
  importacaoModelo: () => request('/api/importacao/modelo'),
  importacaoHistorico: () => request('/api/importacao/historico'),
  importacaoPreview: (csvText) =>
    request('/api/importacao/preview', {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({ csv_text: csvText }),
    }),
  importacaoConfirmar: (csvText, arquivoNome) =>
    request('/api/importacao/confirmar', {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({ csv_text: csvText, arquivo_nome: arquivoNome }),
    }),
};
