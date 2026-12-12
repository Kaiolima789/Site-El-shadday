import { useEffect, useState } from 'react'
import { ExternalLink, LogOut } from 'lucide-react'
import { API_URL } from './config'
import './AdminHeader.css'

function AdminHeader({ authToken, logout, onIrSite, apiStatus, ultimaAtualizacao, onNotificar }) {
  const [lojaAberta, setLojaAberta] = useState(true)
  const [salvandoLoja, setSalvandoLoja] = useState(false)

  useEffect(() => {
    let ativo = true
    async function carregarStatusLoja() {
      try {
        const resposta = await fetch(`${API_URL}/loja/status`)
        if (!resposta.ok) return
        const dados = await resposta.json()
        if (ativo && typeof dados.aberta === 'boolean') {
          setLojaAberta(dados.aberta)
        }
      } catch {
        // mantém padrão visual se o endpoint ainda não responder
      }
    }
    carregarStatusLoja()
    return () => { ativo = false }
  }, [])

  async function alternarLoja(evento) {
    const proximoEstado = evento.target.checked
    const estadoAnterior = lojaAberta
    setLojaAberta(proximoEstado)
    setSalvandoLoja(true)
    try {
      const resposta = await fetch(`${API_URL}/admin/loja`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ aberta: proximoEstado })
      })
      if (resposta.status === 401) {
        logout?.()
        return
      }
      if (!resposta.ok) {
        throw new Error('Erro ao alterar status do restaurante')
      }
      onNotificar?.(
        proximoEstado ? 'Restaurante aberto para pedidos.' : 'Restaurante fechado para novos pedidos.',
        'sucesso'
      )
    } catch {
      setLojaAberta(estadoAnterior)
      onNotificar?.('Não foi possível alterar o status do restaurante.', 'erro')
    } finally {
      setSalvandoLoja(false)
    }
  }

  return (
    <header className="admin-header">
      <div className="admin-header-esquerda">
        <h1>EL SHADDAY • PAINEL ADMIN</h1>
      </div>

      <div className="admin-header-direita">
        {apiStatus && (
          <div className={`admin-api-status admin-api-status-${apiStatus}`} role="status" aria-live="polite">
            <span className="admin-api-status-ponto" aria-hidden="true" />
            <span>
              {apiStatus === 'online' && 'API conectada'}
              {apiStatus === 'offline' && 'API sem conexão — lista pode estar desatualizada'}
              {apiStatus === 'checking' && 'Verificando API...'}
            </span>
            {ultimaAtualizacao && (
              <time dateTime={ultimaAtualizacao.toISOString()}>
                Atualizado às {ultimaAtualizacao.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </time>
            )}
          </div>
        )}

        <label className={`admin-status-toggle ${salvandoLoja ? 'admin-status-salvando' : ''}`}>
          <span className={`status-dot ${lojaAberta ? 'status-dot-aberto' : 'status-dot-fechado'}`} aria-hidden="true" />
          <span className="toggle-texto">
            {lojaAberta ? 'Restaurante Aberto' : 'Restaurante Fechado'}
          </span>
          <input
            type="checkbox"
            checked={lojaAberta}
            disabled={salvandoLoja}
            onChange={alternarLoja}
          />
          <span className="toggle-switch" />
        </label>

        <div className="admin-header-acoes">
          {onIrSite && (
            <button type="button" onClick={onIrSite} className="admin-header-btn" title="Abrir página inicial do site">
              <ExternalLink size={14} aria-hidden="true" />
              <span>Ver site</span>
            </button>
          )}

          {logout && (
            <button type="button" onClick={logout} className="admin-header-btn admin-header-btn-sair" title="Encerrar sessão administrativa">
              <LogOut size={14} aria-hidden="true" />
              <span>Sair</span>
            </button>
          )}
        </div>
      </div>
    </header>
  )
}

export default AdminHeader
