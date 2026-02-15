# BookmarkHub

A modern, real-time bookmark management application built with Next.js, Supabase, and Tailwind CSS. Save, organize, and access your favorite websites from anywhere with Google OAuth authentication and real-time synchronization.

## Features

- **Google OAuth Only**: Secure authentication using Google accounts (no email/password)
- **Private Bookmarks**: Each user's bookmarks are completely private and isolated
- **Real-time Updates**: Bookmarks sync instantly across all open tabs without page refresh
- **Smart Search**: Quickly find bookmarks by title or URL
- **Instant Delete**: Remove bookmarks with confirmation modal
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile
- **Modern UI**: Clean, gradient-based design with smooth animations

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth (Google OAuth)
- **Real-time**: Supabase Realtime subscriptions
- **Styling**: Tailwind CSS 4
- **Language**: TypeScript
- **Deployment**: Vercel

## Live Demo

[Add your Vercel deployment URL here]

## Getting Started

### Prerequisites

- Node.js 18+ installed
- Supabase account ([supabase.com](https://supabase.com))
- Google OAuth credentials configured in Supabase

### Supabase Setup

1. Create a new Supabase project
2. Enable Google OAuth in Authentication > Providers
3. Create the bookmarks table
4. Enable Realtime for the bookmarks table:
   - Go to Database > Replication
   - Enable replication for the `bookmarks` table

### Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd smart-bookmark-app
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env.local` file:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

4. Run the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000)

## Project Structure

```
├── app/
│   ├── auth/
│   │   └── callback/
│   │       └── route.ts          # OAuth callback handler
│   ├── dashboard/
│   │   └── page.tsx              # Main dashboard (protected)
│   ├── layout.tsx                # Root layout
│   ├── page.tsx                  # Landing page
│   └── globals.css               # Global styles
├── components/
│   ├── AddBookmarkForm.tsx       # Form to add new bookmarks
│   ├── BookmarkList.tsx          # Display bookmarks grid
│   ├── BookmarkSearch.tsx        # Search input component
│   ├── DashboardHeader.tsx       # Dashboard header with user info
│   ├── DeleteModal.tsx           # Confirmation modal for del
│   ├── LoginButton.tsx           # Google OAuth login button
│   └── StatsCards.tsx            # Statistics cards
└── lib/
    └── supabase-client.ts        # Supabase client configuration
```

## Problems Encountered & Solutions

### 1. Real-time Subscription Setup

**Problem**: Initial implementation didn't properly handle Supabase Realtime subscriptions, causing bookmarks to not update across tabs.

**Solution**: 
- Implemented proper channel subscription with `postgres_changes` event listener
- Added subscription status monitoring to detect connection issues
- Implemented polling fallback (every 5 seconds) when realtime fails
- Added visual indicator in dashboard header showing realtime status
- Proper cleanup of subscriptions in useEffect return function


### 2. OAuth Callback Route Configuration

**Problem**: Next.js 15+ requires async cookies() API, causing authentication callback to fail with synchronous cookie access.

**Solution**: Updated the auth callback route to use `await cookies()` instead of synchronous access:


### 3. Row Level Security (RLS) Policies

**Problem**: Initially forgot to set up RLS policies, which would allow users to see each other's bookmarks.

**Solution**: Created comprehensive RLS policies ensuring:
- Users can only SELECT their own bookmarks (`auth.uid() = user_id`)
- Users can only INSERT bookmarks with their own user_id
- Users can only DELETE their own bookmarks
- Enabled RLS on the bookmarks table

### 4. Client vs Server Supabase Instances

**Problem**: Confusion between when to use `createBrowserClient` vs `createServerClient`, leading to authentication issues.

**Solution**: 
- Used `createBrowserClient` from `@supabase/ssr` for all client components
- Used `createServerClient` only in the OAuth callback route (server-side)
- Created a reusable `createClient()` helper in `lib/supabase-client.ts`


## Key Implementation Details

### Authentication Flow
1. User clicks "Sign In with Google"
2. Supabase redirects to Google OAuth
3. Google authenticates and redirects to `/auth/callback`
4. Callback route exchanges code for session
5. User redirected to `/dashboard`

### Real-time Synchronization
- Supabase Realtime listens for INSERT, UPDATE, DELETE events
- When any change occurs, all connected clients refetch bookmarks
- Fallback polling ensures updates even if Realtime fails
- Works across multiple browser tabs simultaneously

### Security
- Row Level Security ensures data isolation
- Google OAuth provides secure authentication
- No password storage or management needed
- Supabase handles all security best practices

## Deployment to Vercel

1. Push your code to GitHub
2. Import project in Vercel dashboard
3. Add environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy!

Or use Vercel CLI:
```bash
vercel deploy --prod
```

## Future Enhancements

- Tags/categories for bookmarks
- Bookmark folders/collections
- Browser extension for quick saving
- Export bookmarks to JSON/CSV
- Bookmark sharing (optional public links)
- Dark mode support

## License

MIT
