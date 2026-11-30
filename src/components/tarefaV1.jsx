import React, { useState, useEffect } from "react";
import TarefaItem from "./TarefaItem";
import api, { mensagensDeErro } from "../pages/api";

export function TarefaV1() {
  const [tarefas, setTarefas] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  // ID do utilizador selecionado/ativo
  const [usuarioId, setUsuarioId] = useState("");

  // Estados do formulário de criação
  const [novoNome, setNovoNome] = useState("");
  const [novaDescricao, setNovaDescricao] = useState("");
  const [novaPrioridade, setNovaPrioridade] = useState("baixa");

  // Filtros de visualização
  const [termoPesquisa, setTermoPesquisa] = useState("");
  const [filtroPrioridade, setFiltroPrioridade] = useState("todas");

  // 1. CARREGAR UTILIZADORES E TAREFAS DA API AO INICIAR
  const carregarDadosIniciais = async () => {
    try {
      setCarregando(true);

      const [resUsuarios, resTarefas] = await Promise.all([
        api.get("/usuarios"),
        api.get("/tarefas"),
      ]);

      setUsuarios(resUsuarios.data || []);
      setTarefas(resTarefas.data || []);

      if (resUsuarios.data && resUsuarios.data.length > 0) {
        setUsuarioId(resUsuarios.data[0].id);
      }

      setErro("");
    } catch (err) {
      console.error("Erro ao carregar dados da API:", err);
      setErro(mensagensDeErro(err)[0]);
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregarDadosIniciais();
  }, []);

  // 2. ADICIONAR TAREFA DIRETAMENTE NO BANCO DE DADOS
  const adicionarTarefa = async (e) => {
    e.preventDefault();
    if (!novoNome.trim()) return;
    if (!usuarioId) {
      setErro("Selecione um utilizador responsável!");
      return;
    }

    const novaTarefaPayload = {
      texto: novoNome.trim(),
      descricao: novaDescricao.trim() || undefined,
      usuarioId: Number(usuarioId),
      status: "afazer",
      coluna: "afazer",
      prioridade: novaPrioridade,
    };

    try {
      const resposta = await api.post("/tarefas", novaTarefaPayload);

      setTarefas((prev) => [...prev, resposta.data]);
      setNovoNome("");
      setNovaDescricao("");
      setNovaPrioridade("baixa");
      setErro("");
    } catch (err) {
      console.error("Erro ao criar tarefa:", err);
      setErro("Erro ao criar tarefa: " + mensagensDeErro(err)[0]);
    }
  };

  // 3. MOVER TAREFA NA API (PUT conforme tarefas.routes.js)
  const moverTarefa = async (id, novaColuna) => {
    const tarefaAtual = tarefas.find((t) => t.id === id);

    setTarefas((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, coluna: novaColuna, status: novaColuna } : t
      )
    );

    try {
      await api.put(`/tarefas/${id}`, {
        texto: tarefaAtual?.texto || tarefaAtual?.nome || "Tarefa",
        usuarioId: Number(tarefaAtual?.usuarioId || tarefaAtual?.usuario_id || usuarioId),
        status: novaColuna,
        coluna: novaColuna,
      });
    } catch (err) {
      console.error("Erro ao atualizar status na API:", err);
      carregarDadosIniciais();
    }
  };

  // 4. ELIMINAR TAREFA NA API
  const deletarTarefa = async (id) => {
    try {
      await api.delete(`/tarefas/${id}`);
      setTarefas((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      console.error("Erro ao eliminar tarefa:", err);
      setErro("Erro ao eliminar tarefa: " + mensagensDeErro(err)[0]);
    }
  };

  // FILTRAGEM VISUAL
  const tarefasFiltradas = tarefas.filter((t) => {
    const nomeTarefa = t.texto || t.nome || t.titulo || "";
    const nomeAutor = t.usuarios?.nome || "";
    const bateTexto =
      nomeTarefa.toLowerCase().includes(termoPesquisa.toLowerCase()) ||
      nomeAutor.toLowerCase().includes(termoPesquisa.toLowerCase());

    const batePrioridade =
      filtroPrioridade === "todas" || t.prioridade === filtroPrioridade;

    return bateTexto && batePrioridade;
  });

  const tarefasAfazer = tarefasFiltradas.filter(
    (t) => (t.status || t.coluna || "afazer") === "afazer"
  );
  const tarefasAndamento = tarefasFiltradas.filter(
    (t) => (t.status || t.coluna) === "andamento"
  );
  const tarefasConcluido = tarefasFiltradas.filter(
    (t) => (t.status || t.coluna) === "concluido"
  );

  // Função auxiliar para formatar o texto a apresentar no card
  const formatarTextoTarefa = (tarefa) => {
    const titulo = tarefa.texto || tarefa.nome || tarefa.titulo || "Sem título";
    const autor = tarefa.usuarios?.nome ? ` (${tarefa.usuarios.nome})` : "";
    return `${titulo}${autor}`;
  };

  return (
    <div style={{ padding: "20px", color: "#f8fafc" }}>
      <h2>Painel de Tarefas</h2>

      {erro && (
        <div
          style={{
            background: "#ef444422",
            color: "#f87171",
            padding: "10px",
            borderRadius: "6px",
            marginBottom: "15px",
          }}
        >
          {erro}
        </div>
      )}

      {/* PAINEL DE SELEÇÃO DE UTILIZADOR & PESQUISA */}
      <div
        style={{
          display: "flex",
          gap: "10px",
          marginBottom: "20px",
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <div>
          <label
            style={{
              fontSize: "0.85rem",
              color: "#a8b1c7",
              marginRight: "6px",
            }}
          >
            Utilizador Ativo:
          </label>
          <select
            value={usuarioId}
            onChange={(e) => setUsuarioId(e.target.value)}
            style={{
              padding: "8px 12px",
              borderRadius: "6px",
              border: "1px solid #475569",
              background: "#1e293b",
              color: "#fff",
            }}
          >
            {usuarios.map((u) => (
              <option key={u.id} value={u.id}>
                {u.nome} ({u.email})
              </option>
            ))}
          </select>
        </div>

        <input
          type="text"
          placeholder="🔍 Pesquisar tarefa ou responsável..."
          value={termoPesquisa}
          onChange={(e) => setTermoPesquisa(e.target.value)}
          style={{
            flex: "1 1 200px",
            padding: "8px 12px",
            borderRadius: "6px",
            border: "1px solid #475569",
            background: "#0f172a",
            color: "#fff",
          }}
        />

        <select
          value={filtroPrioridade}
          onChange={(e) => setFiltroPrioridade(e.target.value)}
          style={{
            padding: "8px 12px",
            borderRadius: "6px",
            border: "1px solid #475569",
            background: "#0f172a",
            color: "#fff",
          }}
        >
          <option value="todas">Todas as Prioridades</option>
          <option value="baixa">Baixa</option>
          <option value="media">Média</option>
          <option value="alta">Alta</option>
        </select>
      </div>

      {/* FORMULÁRIO DE ADICIONAR TAREFA */}
      <form
        onSubmit={adicionarTarefa}
        style={{
          display: "flex",
          gap: "10px",
          marginBottom: "25px",
          background: "#1e293b",
          padding: "15px",
          borderRadius: "8px",
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <input
          type="text"
          placeholder="Nome da tarefa..."
          value={novoNome}
          onChange={(e) => setNovoNome(e.target.value)}
          required
          style={{
            flex: "1 1 200px",
            padding: "8px 12px",
            borderRadius: "6px",
            border: "1px solid #475569",
            background: "#0f172a",
            color: "#fff",
          }}
        />

        <input
          type="text"
          placeholder="Descrição (opcional)"
          value={novaDescricao}
          onChange={(e) => setNovaDescricao(e.target.value)}
          style={{
            flex: "1 1 150px",
            padding: "8px 12px",
            borderRadius: "6px",
            border: "1px solid #475569",
            background: "#0f172a",
            color: "#fff",
          }}
        />

        <select
          value={novaPrioridade}
          onChange={(e) => setNovaPrioridade(e.target.value)}
          style={{
            padding: "8px 12px",
            borderRadius: "6px",
            border: "1px solid #475569",
            background: "#0f172a",
            color: "#fff",
          }}
        >
          <option value="baixa">Baixa</option>
          <option value="media">Média</option>
          <option value="alta">Alta</option>
        </select>

        <button
          type="submit"
          style={{
            padding: "8px 16px",
            background: "#22c55e",
            color: "#fff",
            border: "none",
            borderRadius: "6px",
            fontWeight: "bold",
            cursor: "pointer",
          }}
        >
          + Adicionar
        </button>
      </form>

      {/* QUADRO KANBAN */}
      {carregando ? (
        <div style={{ textAlign: "center", padding: "40px" }}>
          A carregar dados do banco...
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "20px",
          }}
        >
          {/* A FAZER */}
          <div
            className="kanban-coluna"
            style={{
              background: "#0f172a",
              padding: "15px",
              borderRadius: "8px",
            }}
          >
            <h3
              style={{
                borderBottom: "2px solid #ef4444",
                paddingBottom: "8px",
                marginTop: 0,
              }}
            >
              📌 A Fazer ({tarefasAfazer.length})
            </h3>
            <ul style={{ padding: 0, margin: 0, listStyle: "none" }}>
              {tarefasAfazer.map((tarefa) => (
                <TarefaItem
                  key={tarefa.id}
                  id={tarefa.id}
                  nome={tarefa.texto || tarefa.nome}
                  texto={formatarTextoTarefa(tarefa)}
                  usuarios={tarefa.usuarios}
                  prioridade={tarefa.prioridade || "media"}
                  cidade={tarefa.descricao || ""}
                  onDeletar={() => deletarTarefa(tarefa.id)}
                  onMover={moverTarefa}
                  colunaAnterior={null}
                  colunaProxima="andamento"
                />
              ))}
            </ul>
          </div>

          {/* EM ANDAMENTO */}
          <div
            className="kanban-coluna"
            style={{
              background: "#0f172a",
              padding: "15px",
              borderRadius: "8px",
            }}
          >
            <h3
              style={{
                borderBottom: "2px solid #f59e0b",
                paddingBottom: "8px",
                marginTop: 0,
              }}
            >
              ⏳ Em Andamento ({tarefasAndamento.length})
            </h3>
            <ul style={{ padding: 0, margin: 0, listStyle: "none" }}>
              {tarefasAndamento.map((tarefa) => (
                <TarefaItem
                  key={tarefa.id}
                  id={tarefa.id}
                  nome={tarefa.texto || tarefa.nome}
                  texto={formatarTextoTarefa(tarefa)}
                  usuarios={tarefa.usuarios}
                  prioridade={tarefa.prioridade || "media"}
                  cidade={tarefa.descricao || ""}
                  onDeletar={() => deletarTarefa(tarefa.id)}
                  onMover={moverTarefa}
                  colunaAnterior="afazer"
                  colunaProxima="concluido"
                />
              ))}
            </ul>
          </div>

          {/* CONCLUÍDO */}
          <div
            className="kanban-coluna"
            style={{
              background: "#0f172a",
              padding: "15px",
              borderRadius: "8px",
            }}
          >
            <h3
              style={{
                borderBottom: "2px solid #22c55e",
                paddingBottom: "8px",
                marginTop: 0,
              }}
            >
              ✅ Concluído ({tarefasConcluido.length})
            </h3>
            <ul style={{ padding: 0, margin: 0, listStyle: "none" }}>
              {tarefasConcluido.map((tarefa) => (
                <TarefaItem
                  key={tarefa.id}
                  id={tarefa.id}
                  nome={tarefa.texto || tarefa.nome}
                  texto={formatarTextoTarefa(tarefa)}
                  usuarios={tarefa.usuarios}
                  prioridade={tarefa.prioridade || "media"}
                  cidade={tarefa.descricao || ""}
                  concluida={true}
                  onDeletar={() => deletarTarefa(tarefa.id)}
                  onMover={moverTarefa}
                  colunaAnterior="andamento"
                  colunaProxima={null}
                />
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

export default TarefaV1;