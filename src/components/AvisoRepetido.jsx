// Conteúdo da janela "Cliente já cadastrado?": lista quem já tem o mesmo nome ou telefone.
// Usado na aba Clientes e no "+ Novo cliente" de dentro da OS, para o aviso ser igual nos dois.
export default function AvisoRepetido({ repetidos }) {
  return (
    <>
      <p>Já existe cliente com o mesmo nome ou telefone:</p>
      <ul className="cr-lista">
        {repetidos.map(({ c, nome, telefone }) => (
          <li key={c.id}>
            <strong>{c.nome}</strong> · {c.telefone}
            {/* diz o que coincidiu, para ficar claro se é a mesma pessoa ou só um nome igual */}
            <span className="mudo"> (mesmo {nome && telefone ? "nome e telefone" : nome ? "nome" : "telefone"})</span>
          </li>
        ))}
      </ul>
      <p className="mudo">Confira se não é a mesma pessoa antes de criar outro cadastro.</p>
    </>
  );
}
