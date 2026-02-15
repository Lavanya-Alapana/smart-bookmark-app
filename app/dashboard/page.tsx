'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase-client'
import { User } from '@supabase/supabase-js'
import { useRouter } from 'next/navigation'
import DashboardHeader from '@/components/DashboardHeader'
import StatsCards from '@/components/StatsCards'
import AddBookmarkForm from '@/components/AddBookmarkForm'
import BookmarkSearch from '@/components/BookmarkSearch'
import DeleteModal from '@/components/DeleteModal'
import BookmarkList from '@/components/BookmarkList'

type Bookmark = {
  id: string
  title: string
  url: string
  user_id: string
  created_at: string
}

export default function Dashboard() {
  const [user, setUser] = useState<User | null>(null)
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [deleteModal, setDeleteModal] = useState<{ show: boolean; bookmarkId: string | null; title: string }>({
    show: false,
    bookmarkId: null,
    title: ''
  })
  const [realtimeEnabled, setRealtimeEnabled] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const fetchBookmarks = async () => {
    const { data, error } = await supabase
      .from('bookmarks')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching bookmarks:', error)
      return
    }

    setBookmarks(data || [])
  }

  const handleAddBookmark = async (title: string, url: string) => {
    if (!user) return

    const { error } = await supabase
      .from('bookmarks')
      .insert([{ title, url, user_id: user.id }])

    if (error) {
      console.error('Error adding bookmark:', error)
      return
    }

    await fetchBookmarks()
  }

  const filteredBookmarks = bookmarks.filter(bookmark =>
    bookmark.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    bookmark.url.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const confirmDelete = (id: string, title: string) => {
    setDeleteModal({ show: true, bookmarkId: id, title })
  }

  const handleDeleteBookmark = async () => {
    if (!deleteModal.bookmarkId) return

    const { error } = await supabase
      .from('bookmarks')
      .delete()
      .eq('id', deleteModal.bookmarkId)

    if (error) {
      console.error('Error deleting bookmark:', error)
      return
    }

    setDeleteModal({ show: false, bookmarkId: null, title: '' })
    await fetchBookmarks()
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  useEffect(() => {
    const initAuth = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        router.push('/')
        return
      }
      
      setUser(user)
      await fetchBookmarks()
      setLoading(false)
    }

    initAuth()

    // Set up real-time subscription
    const channel = supabase
      .channel('bookmarks-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'bookmarks'
        },
        (payload) => {
          console.log('Real-time event received:', payload)
          fetchBookmarks()
        }
      )
      .subscribe((status) => {
        console.log('Realtime subscription status:', status)
        if (status === 'SUBSCRIBED') {
          setRealtimeEnabled(true)
          console.log('✓ Realtime is enabled and working!')
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          console.warn('⚠ Realtime subscription failed. Using polling fallback.')
          setRealtimeEnabled(false)
        }
      })

    // Fallback: Poll for updates every 5 seconds if realtime fails
    let pollInterval: NodeJS.Timeout
    const startPolling = () => {
      pollInterval = setInterval(() => {
        if (!realtimeEnabled) {
          console.log('Polling for updates...')
          fetchBookmarks()
        }
      }, 5000)
    }

    // Start polling after 3 seconds (give realtime a chance to connect)
    const pollTimeout = setTimeout(startPolling, 3000)

    return () => {
      console.log('Cleaning up realtime subscription')
      supabase.removeChannel(channel)
      clearTimeout(pollTimeout)
      if (pollInterval) clearInterval(pollInterval)
    }
  }, [realtimeEnabled])

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-600 font-medium">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <DeleteModal
        show={deleteModal.show}
        title={deleteModal.title}
        onCancel={() => setDeleteModal({ show: false, bookmarkId: null, title: '' })}
        onConfirm={handleDeleteBookmark}
      />

      <DashboardHeader
        user={user}
        realtimeEnabled={realtimeEnabled}
        onSignOut={handleSignOut}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <StatsCards bookmarks={bookmarks} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <AddBookmarkForm onSubmit={handleAddBookmark} />
          </div>

          <div className="lg:col-span-2">
            <BookmarkSearch value={searchQuery} onChange={setSearchQuery} />

            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-gray-900">
                {searchQuery ? `Results (${filteredBookmarks.length})` : `All Bookmarks (${bookmarks.length})`}
              </h2>
            </div>

            <BookmarkList
              bookmarks={filteredBookmarks}
              searchQuery={searchQuery}
              onDelete={confirmDelete}
            />
          </div>
        </div>
      </main>
    </div>
  )
}
