'use client';

import { useState, useEffect, useRef } from 'react';

export default function HomePage() {
    const ADMIN_PASSCODE = "ESTUDIANGLISH2026";

    const [posts, setPosts] = useState([]);
    const [likes, setLikes] = useState({});
    const [currentFilter, setCurrentFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [showAdminModal, setShowAdminModal] = useState(false);
    const [showAdminPanel, setShowAdminPanel] = useState(false);
    const [adminPasscode, setAdminPasscode] = useState('');
    const [toastMessage, setToastMessage] = useState('');
    const [showToast, setShowToast] = useState(false);
    const [editPostId, setEditPostId] = useState('');
    const [postTitle, setPostTitle] = useState('');
    const [postDescription, setPostDescription] = useState('');
    const [postType, setPostType] = useState('video');
    const [postUrl, setPostUrl] = useState('');
    const [postThumbnail, setPostThumbnail] = useState('');
    const [postTags, setPostTags] = useState('');
    const [postFeatured, setPostFeatured] = useState(false);
    const [userId, setUserId] = useState('');

    // Initialize userId on client-side only
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const stored = localStorage.getItem('estudianglish_user_id');
            if (stored) {
                setUserId(stored);
            } else {
                const newId = 'user_' + Math.random().toString(36).substr(2, 9);
                localStorage.setItem('estudianglish_user_id', newId);
                setUserId(newId);
            }
        }
    }, []);

    const importFileRef = useRef(null);

    // Fetch posts from database
    useEffect(() => {
        fetchPosts();
    }, []);

    // Fetch likes when userId is available
    useEffect(() => {
        if (userId) {
            fetchLikes();
        }
    }, [userId]);

    const fetchPosts = async () => {
        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/posts`);
            const data = await response.json();
            setPosts(data);
        } catch (error) {
            console.error('Error fetching posts:', error instanceof Error ? error.message : String(error));
        }
    };

    const fetchLikes = async () => {
        if (!userId) return; // Don't fetch if userId is not set yet
        
        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/likes?userId=${userId}`);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const likedPostIds = await response.json();
            const likesObj = {};
            likedPostIds.forEach(id => {
                likesObj[id] = true;
            });
            setLikes(likesObj);
        } catch (error) {
            console.error('Error fetching likes:', error instanceof Error ? error.message : JSON.stringify(error));
        }
    };

    useEffect(() => {
        if (showToast) {
            const timer = setTimeout(() => setShowToast(false), 2500);
            return () => clearTimeout(timer);
        }
    }, [showToast]);

    const toggleLike = async (postId) => {
        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/likes`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ postId, userId })
            });
            const data = await response.json();
            
            setLikes(prev => ({
                ...prev,
                [postId]: data.liked
            }));
        } catch (error) {
            console.error('Error toggling like:', error instanceof Error ? error.message : String(error));
        }
    };

    const sharePost = (post) => {
        const text = `Mira este recurso de Estudianglish 💙:\n${post.title}\n${post.url}`;
        const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
        window.open(url, '_blank');
    };

    const copyLink = (post) => {
        navigator.clipboard.writeText(post.url).then(() => {
            showToastMessage('Link copiado');
        });
    };

    const showToastMessage = (message) => {
        setToastMessage(message);
        setShowToast(true);
    };

    const getYouTubeEmbedUrl = (url) => {
        const videoIdMatch = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/);
        if (videoIdMatch) {
            return `https://www.youtube.com/embed/${videoIdMatch[1]}`;
        }
        return url;
    };

    const openAdminModal = () => {
        setShowAdminModal(true);
        setShowAdminPanel(false);
        setAdminPasscode('');
    };

    const closeAdminModal = () => {
        setShowAdminModal(false);
    };

    const checkAdminPasscode = () => {
        if (adminPasscode === ADMIN_PASSCODE) {
            setShowAdminPanel(true);
        } else {
            showToastMessage('Código incorrecto');
        }
    };

    const handlePostSubmit = async (e) => {
        e.preventDefault();
        
        const tags = postTags.split(',').map(t => t.trim()).filter(t => t);
        const postData = {
            adminPasscode,
            title: postTitle,
            description: postDescription,
            type: postType,
            url: postUrl,
            thumbnail: postThumbnail,
            tags,
            featured: postFeatured
        };

        try {
            if (editPostId) {
                // Update existing post
                const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/posts`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ ...postData, id: editPostId })
                });
                
                if (!response.ok) {
                    const error = await response.json();
                    showToastMessage(error.error || 'Error al actualizar');
                    return;
                }
                
                showToastMessage('Post actualizado');
            } else {
                // Create new post
                const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/posts`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(postData)
                });
                
                if (!response.ok) {
                    const error = await response.json();
                    showToastMessage(error.error || 'Error al crear');
                    return;
                }
                
                showToastMessage('Post creado');
            }
            
            fetchPosts();
            resetForm();
        } catch (error) {
            console.error('Error saving post:', error instanceof Error ? error.message : String(error));
            showToastMessage('Error al guardar');
        }
    };

    const editPost = (id) => {
        const post = posts.find(p => p.id === id);
        setEditPostId(post.id.toString());
        setPostTitle(post.title);
        setPostDescription(post.description);
        setPostType(post.type);
        setPostUrl(post.url);
        setPostThumbnail(post.thumbnail || '');
        setPostTags(post.tags.join(', '));
        setPostFeatured(post.featured);
    };

    const deletePost = async (id) => {
        if (!confirm('¿Eliminar este post?')) return;
        
        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/posts?id=${id}&adminPasscode=${adminPasscode}`, {
                method: 'DELETE'
            });
            
            if (!response.ok) {
                const error = await response.json();
                showToastMessage(error.error || 'Error al eliminar');
                return;
            }
            
            showToastMessage('Post eliminado');
            fetchPosts();
        } catch (error) {
            console.error('Error deleting post:', error instanceof Error ? error.message : String(error));
            showToastMessage('Error al eliminar');
        }
    };

    const resetForm = () => {
        setEditPostId('');
        setPostTitle('');
        setPostDescription('');
        setPostType('video');
        setPostUrl('');
        setPostThumbnail('');
        setPostTags('');
        setPostFeatured(false);
    };

    const exportPosts = () => {
        const blob = new Blob([JSON.stringify(posts, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'estudianglish-posts.json';
        a.click();
        showToastMessage('Posts exportados');
    };

    const importPosts = async (event) => {
        const file = event.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = async function(e) {
            try {
                const importedPosts = JSON.parse(e.target.result);
                
                // Import each post through the API
                for (const post of importedPosts) {
                    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/posts`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            adminPasscode,
                            title: post.title,
                            description: post.description,
                            type: post.type,
                            url: post.url,
                            thumbnail: post.thumbnail || '',
                            tags: post.tags,
                            featured: post.featured
                        })
                    });
                }
                
                fetchPosts();
                showToastMessage('Posts importados');
                event.target.value = ''; // Reset file input
            } catch (error) {
                console.error('Error importing:', error instanceof Error ? error.message : String(error));
                showToastMessage('Error al importar');
            }
        };
        reader.readAsText(file);
    };

    const renderPost = (post) => {
        const isLiked = likes[post.id] || false;

        let mediaHtml = null;
        if (post.type === 'video') {
            const embedUrl = getYouTubeEmbedUrl(post.url);
            mediaHtml = (
                <div className="video-container mb-4">
                    <iframe src={embedUrl} frameBorder="0" allowFullScreen></iframe>
                </div>
            );
        } else if (post.type === 'audio') {
            mediaHtml = (
                <audio controls className="w-full mb-4" style={{ borderRadius: '12px' }}>
                    <source src={post.url} type="audio/mpeg" />
                </audio>
            );
        } else if (post.thumbnail) {
            mediaHtml = <img src={post.thumbnail} className="w-full h-48 object-cover rounded-xl mb-4" alt={post.title} />;
        }

        const badgeClass = `badge-${post.type}`;
        const date = new Date(post.created_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });

        return (
            <div key={post.id} className="card p-6">
                {mediaHtml}
                <div className="flex items-center gap-2 mb-3">
                    <span className={`badge ${badgeClass}`}>{post.type}</span>
                    {post.tags.map((tag, idx) => (
                        <span key={idx} className="tag">{tag}</span>
                    ))}
                </div>
                <h3 className="font-bold text-xl mb-2">{post.title}</h3>
                <p className="text-gray-600 mb-4">{post.description}</p>
                
                <button onClick={() => window.open(post.url, '_blank')} className="btn-primary w-full mb-4">
                    Abrir Recurso
                </button>

                <div className="text-gray-500 text-sm mt-3">
                    <p>Publicado por Miss Adri · {date}</p>
                </div>
            </div>
        );
    };

    const renderFeaturedPost = (post) => {
        const badgeClass = `badge-${post.type}`;
        return (
            <div key={post.id} className="carousel-item card p-4">
                <div className="mb-3">
                    <span className={`badge ${badgeClass}`}>{post.type}</span>
                </div>
                <h4 className="font-bold text-lg mb-2">{post.title}</h4>
                <p className="text-gray-600 text-sm mb-4 line-clamp-2">{post.description}</p>
                <button onClick={() => window.open(post.url, '_blank')} className="btn-primary w-full text-sm">
                    Abrir
                </button>
            </div>
        );
    };

    const getFilteredPosts = () => {
        let filtered = [...posts];
        if (currentFilter !== 'all') {
            filtered = filtered.filter(p => p.type === currentFilter);
        }
        if (searchQuery) {
            filtered = filtered.filter(p => 
                p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                p.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                p.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
            );
        }
        return filtered;
    };

    const featuredPosts = posts.filter(p => p.featured);
    const filteredPosts = getFilteredPosts();

    return (
      <>
        <div className="pt-[55px]">
          {/* CONFIGURACIÓN */}
    

    {/* HEADER STICKY */}
    <header className="header-sticky">
        <div className="flex items-center justify-between px-4 py-3 max-w-7xl mx-auto">
            <div className="flex items-center gap-3">
                <img src="https://app-cdn.appgen.com/14572c8a-f046-4cf3-88eb-f9f9f6cb4f6a/assets/uploaded_1772547733085_3n4ocv.png" alt="Logo Estudianglish" className="w-10 h-10 object-contain" />
                <h1 className="text-white font-bold text-lg tracking-wide">HACKLAB – Estudianglish</h1>
            </div>

        </div>
    </header>

    {/* BANNER HERO */}
    <section className="hero-banner flex items-center justify-center text-center px-6">
        <div>


        </div>
    </section>

    {/* BÚSQUEDA + FILTROS */}
    <section className="max-w-7xl mx-auto px-4 py-6">
        <input 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Busca por título, tema o palabra clave…" 
            className="mb-4" 
        />
        
        <div className="flex gap-2 overflow-x-auto pb-2">
            <span 
                className={`chip ${currentFilter === 'all' ? 'active' : ''}`}
                onClick={() => setCurrentFilter('all')}
            >
                Todo
            </span>
            <span 
                className={`chip ${currentFilter === 'video' ? 'active' : ''}`}
                onClick={() => setCurrentFilter('video')}
            >
                Video
            </span>
            <span 
                className={`chip ${currentFilter === 'pdf' ? 'active' : ''}`}
                onClick={() => setCurrentFilter('pdf')}
            >
                PDF
            </span>
            <span 
                className={`chip ${currentFilter === 'audio' ? 'active' : ''}`}
                onClick={() => setCurrentFilter('audio')}
            >
                Audio
            </span>
            <span 
                className={`chip ${currentFilter === 'link' ? 'active' : ''}`}
                onClick={() => setCurrentFilter('link')}
            >
                Link
            </span>
        </div>
    </section>

    {/* RECURSOS DESTACADOS */}
    {featuredPosts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 py-6">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-2xl font-bold">Recursos Destacados</h3>
                <a href="#feed" className="text-[#1040D0] font-semibold text-sm">Ver todo</a>
            </div>
            <div className="carousel">
                {featuredPosts.map(renderFeaturedPost)}
            </div>
        </section>
    )}

    {/* FEED PRINCIPAL */}
    <section id="feed" className="max-w-3xl mx-auto px-4 py-6">
        <div className="space-y-6">
            {filteredPosts.map(renderPost)}
        </div>
    </section>

    {/* FOOTER */}
    <footer className="text-center py-8 mt-12 border-t border-gray-200">
        <p className="text-gray-600 mb-1">© Estudianglish By Miss Adri</p>
        <p className="text-gray-500 text-sm mb-3">Recursos públicos gratuitos.</p>
        <button onClick={openAdminModal} className="bg-[#1040D0] text-white px-6 py-3 rounded-full font-bold shadow-lg hover:bg-blue-800 mt-4">
            Subir Recurso
        </button>
    </footer>

    {/* MODAL ADMIN */}
    <div className={`modal ${showAdminModal ? 'show' : ''}`}>
        <div className="modal-content">
            {!showAdminPanel ? (
                <div>
                    <h3 className="text-2xl font-bold mb-4">Acceso Admin</h3>
                    <input 
                        type="password" 
                        value={adminPasscode}
                        onChange={(e) => setAdminPasscode(e.target.value)}
                        placeholder="Código de acceso" 
                    />
                    <div className="flex gap-3 mt-4">
                        <button onClick={checkAdminPasscode} className="btn-primary flex-1">Acceder</button>
                        <button onClick={closeAdminModal} className="btn-secondary">Cancelar</button>
                    </div>
                </div>
            ) : (
                <div>
                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-2xl font-bold">Panel Admin</h3>
                    <button onClick={closeAdminModal} className="text-gray-500 text-2xl">&times;</button>
                </div>

                <form onSubmit={handlePostSubmit} className="space-y-4 mb-6">
                    <div>
                        <label className="block font-semibold mb-2">Título</label>
                        <input 
                            type="text" 
                            value={postTitle}
                            onChange={(e) => setPostTitle(e.target.value)}
                            required 
                        />
                    </div>

                    <div>
                        <label className="block font-semibold mb-2">Descripción</label>
                        <textarea 
                            rows={3} 
                            value={postDescription}
                            onChange={(e) => setPostDescription(e.target.value)}
                            required
                        ></textarea>
                    </div>

                    <div>
                        <label className="block font-semibold mb-2">Tipo</label>
                        <select 
                            value={postType}
                            onChange={(e) => setPostType(e.target.value)}
                            required
                        >
                            <option value="video">Video</option>
                            <option value="pdf">PDF</option>
                            <option value="audio">Audio</option>
                            <option value="link">Link</option>
                        </select>
                    </div>

                    <div>
                        <label className="block font-semibold mb-2">URL del recurso</label>
                        <input 
                            type="url" 
                            value={postUrl}
                            onChange={(e) => setPostUrl(e.target.value)}
                            placeholder="https://..." 
                            required 
                        />
                    </div>

                    <div>
                        <label className="block font-semibold mb-2">Thumbnail URL (opcional)</label>
                        <input 
                            type="url" 
                            value={postThumbnail}
                            onChange={(e) => setPostThumbnail(e.target.value)}
                            placeholder="https://..." 
                        />
                    </div>

                    <div>
                        <label className="block font-semibold mb-2">Etiquetas (separadas por coma)</label>
                        <input 
                            type="text" 
                            value={postTags}
                            onChange={(e) => setPostTags(e.target.value)}
                            placeholder="gramática, vocabulario, pronunciación" 
                        />
                    </div>

                    <div className="flex items-center gap-2">
                        <input 
                            type="checkbox" 
                            id="postFeatured" 
                            className="w-5 h-5" 
                            checked={postFeatured}
                            onChange={(e) => setPostFeatured(e.target.checked)}
                        />
                        <label htmlFor="postFeatured" className="font-semibold">Destacado</label>
                    </div>

                    <div className="flex gap-3">
                        <button type="submit" className="btn-primary flex-1">Guardar</button>
                        <button type="button" onClick={resetForm} className="btn-secondary">Limpiar</button>
                    </div>
                </form>

                <div className="mb-4">
                    <h4 className="font-bold mb-3">Posts Existentes</h4>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                        {posts.map(post => (
                            <div key={post.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                <div className="flex-1">
                                    <p className="font-semibold">{post.title}</p>
                                    <p className="text-sm text-gray-500">{post.type} {post.featured ? '⭐' : ''}</p>
                                </div>
                                <div className="flex gap-2">
                                    <button onClick={() => editPost(post.id)} className="text-blue-600 text-sm font-semibold">Editar</button>
                                    <button onClick={() => deletePost(post.id)} className="text-red-600 text-sm font-semibold">Eliminar</button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="flex gap-2">
                    <button onClick={exportPosts} className="btn-secondary text-sm flex-1">Exportar JSON</button>
                    <button onClick={() => importFileRef.current?.click()} className="btn-secondary text-sm flex-1">Importar JSON</button>
                </div>
                <input 
                    ref={importFileRef}
                    type="file" 
                    accept=".json" 
                    style={{ display: 'none' }} 
                    onChange={importPosts} 
                />
            </div>
            )}
        </div>
    </div>

    {/* TOAST */}
    <div className={`toast ${showToast ? 'show' : ''}`}>{toastMessage}</div>
        </div>
      </>
    );
}
