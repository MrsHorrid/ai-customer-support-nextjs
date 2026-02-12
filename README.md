# AI Customer Support

A production-ready AI-powered customer support widget for small businesses, built with Next.js 14, TypeScript, and Tailwind CSS.

## Features

- **Landing Page** - Marketing page with pricing and features
- **Authentication** - Email/password login with NextAuth.js
- **Dashboard** - Overview of conversations, stats, and quick actions
- **Conversations** - View and manage customer chats, reply as agent
- **Knowledge Base** - Add FAQs and documentation for AI training
- **Settings** - Customize widget appearance, AI behavior, and billing
- **Widget** - Embeddable chat widget for any website
- **AI Integration** - OpenAI-powered responses with knowledge base context

## Tech Stack

- Next.js 14+ with App Router
- TypeScript (strict mode)
- Tailwind CSS for styling
- NextAuth.js for authentication
- Prisma + SQLite for database
- OpenAI API for AI responses

## Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn
- OpenAI API key

### Installation

1. Clone the repository and navigate to the project:
```bash
cd projects/ai-customer-support-nextjs
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.local .env
```

Edit `.env` with your values:
```env
DATABASE_URL="file:./dev.db"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key-change-this-in-production"
OPENAI_API_KEY="sk-your-openai-api-key"
APP_URL="http://localhost:3000"
```

4. Set up the database:
```bash
npx prisma migrate dev --name init
npx prisma generate
```

5. Run the development server:
```bash
npm run dev
```

6. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
src/
├── app/                    # Next.js App Router
│   ├── api/               # API routes
│   │   ├── auth/          # NextAuth.js endpoints
│   │   ├── conversations/ # Conversation management
│   │   ├── knowledge/     # Knowledge base CRUD
│   │   ├── register/      # Business registration
│   │   ├── settings/      # Settings update endpoints
│   │   └── widget/        # Public widget API
│   ├── (dashboard)/       # Dashboard layout and pages
│   ├── login/             # Login page
│   ├── register/          # Registration page
│   └── page.tsx           # Landing page
├── components/            # React components
├── lib/                   # Utility functions
│   ├── auth.ts           # NextAuth config
│   ├── db.ts             # Prisma client
│   └── utils.ts          # Helper functions
├── types/                 # TypeScript types
└── prisma/
    └── schema.prisma     # Database schema
```

## API Routes

### Authentication
- `POST /api/auth/[...nextauth]` - NextAuth.js endpoints
- `POST /api/register` - Create new business account

### Dashboard
- `GET /api/conversations` - List conversations
- `POST /api/conversations/[id]/messages` - Add message
- `PATCH /api/conversations/[id]/status` - Update status

### Knowledge Base
- `POST /api/knowledge` - Create knowledge item
- `DELETE /api/knowledge/[id]` - Delete knowledge item

### Settings
- `PATCH /api/settings/widget` - Update widget config
- `PATCH /api/settings/ai` - Update AI config

### Widget API (Public)
- `GET /api/widget/init?token=xxx` - Initialize widget
- `POST /api/widget/conversation` - Create conversation
- `POST /api/widget/chat` - Send/receive messages

## Widget Embed Code

Add this code to your website:

```html
<!-- AI Customer Support Widget -->
<script src="https://your-domain.com/widget.js" data-token="YOUR_WIDGET_TOKEN"></script>
<!-- End AI Customer Support Widget -->
```

Get your widget token from the Settings > Widget page after logging in.

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Connect your repository to Vercel
3. Add environment variables in Vercel dashboard:
   - `DATABASE_URL`
   - `NEXTAUTH_SECRET`
   - `NEXTAUTH_URL`
   - `OPENAI_API_KEY`
   - `APP_URL`
4. Deploy!

### Other Platforms

1. Build the application:
```bash
npm run build
```

2. Start the production server:
```bash
npm start
```

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | SQLite database path | Yes |
| `NEXTAUTH_URL` | Your app URL | Yes |
| `NEXTAUTH_SECRET` | Random secret for JWT | Yes |
| `OPENAI_API_KEY` | OpenAI API key | Yes |
| `APP_URL` | Public app URL | Yes |

## Database Schema

See `prisma/schema.prisma` for the complete database schema including:
- Business (accounts)
- Conversation (customer chats)
- Message (chat messages)
- KnowledgeItem (FAQs and docs)

## Development Tips

- Use `npm run dev` for development with hot reload
- Run `npx prisma studio` to view/edit database
- Use `npx prisma migrate dev` to create migrations
- Check the browser console for widget debugging

## License

MIT