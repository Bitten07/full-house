Full House

Full House é uma plataforma web para jogar RPG de mesa online com amigos.

A ideia nasceu de um grupo de amigos que jogava junto e sentia falta de uma plataforma mais flexível, personalizada e agradável para campanhas de RPG. O objetivo inicial é criar uma ferramenta funcional para mesas próprias, mas com potencial para futuramente se tornar uma plataforma completa para diferentes grupos, sistemas e estilos de jogo.

Objetivo do projeto

Criar uma plataforma inspirada em ferramentas como Roll20, mas com foco em simplicidade, personalização e recursos pensados diretamente para jogadores e mestres.

A primeira versão jogável do Full House deve permitir:

criação de contas;
login com autenticação real;
criação e entrada em mesas;
gerenciamento de jogadores;
uso de mapas;
armazenamento de documentos da campanha;
fichas de personagens;
rolagem de dados;
suporte para mestre e jogadores.
Tecnologias utilizadas
Frontend
Vue 3
Vite
Vue Router
Socket.IO client
lucide-vue-next (ícones)
Backend
Node.js
Express
Supabase
PostgreSQL
JWT para autenticação
bcrypt para criptografia de senhas
dotenv para variáveis de ambiente
CORS para comunicação entre front e back
Estrutura do projeto
Full-House/
├── backend/
│   ├── server.js
│   ├── supabase.js
│   ├── package.json
│   ├── package-lock.json
│   └── .env.example
│
├── frontend/          (detalhes em frontend/README.md)
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   └── src/
│       ├── views/        login e mesa
│       ├── components/   mapa, dados, combate, fichas, documentos
│       ├── stores/       estado da sessão, rolagens, combate, mapa, docs, fichas
│       ├── services/     api.js (REST) e socket.js (tempo real)
│       └── lib/          dados, armazenamento e regras dos sistemas
│
├── .gitignore
└── README.md

Como rodar

Backend:
cd backend
npm install
npm run dev        (precisa do backend/.env com as chaves do Supabase e JWT_SECRET)

Frontend:
cd frontend
npm install
npm run dev        (abre em http://localhost:5173 e fala com http://localhost:3000)
