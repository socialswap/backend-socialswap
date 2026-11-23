const express = require('express');
const {
  getChannels,
  getChannel,
  updateChannel,
  deleteChannel,
  getChannelsByStatus,
  searchChannels,
  getChannelsBySeller,
  demandingChannel,
  getAdminUserChannels,
  getChannelByUsername,
  approveChannel,
  rejectChannel,
  toggleChannelVisibility,
  toggleChannelSold
} = require('../controllers/channelController');
const router = express.Router();
const auth = require('../middleware/auth');
const { responseCache } = require('../middleware/responseCache');

// Cache-control middleware for public routes
const cache = (seconds) => (req, res, next) => {
  res.set('Cache-Control', `public, max-age=${seconds}, stale-while-revalidate=${seconds * 2}`);
  next();
};
const { signup } = require('../controllers/signup');
const { login } = require('../controllers/login');
const { googleLogin } = require('../controllers/googleAuth');
const { getContactNumbers, saveContactNumbers } = require('../controllers/contactNumbers');
const { getCart, addToCart, removeFromCart, updateCartItem, clearCart } = require('../controllers/cart');
const {getUserProfile,updateUserProfile, updateUserRole, deleteUser, getUser, getAllUsers, changePassword, adminUpdateUser, uploadAvatar, checkUsernameAvailability, getPublicUserProfile} = require('../controllers/profile')
const multer = require('multer');
const { upload, createChannel } = require('../middleware/multer');
const { createBlog, updateBlog, deleteBlog, getBlogs, getAllBlogs, getBlog, incrementBlogViews, uploadBlogImage, deleteBlogImage } = require('../controllers/blogs');
const { getSitemap } = require('../controllers/sitemapController');
const { getChannelInfo } = require('../controllers/youtubeController');
const { getChatThread, getAllThreads, getThreadById, getThreadByUserId, uploadChatImage, getUnreadCount, saveChatPhone, requireAdmin: requireChatAdmin } = require('../controllers/chatController');
const { createDeal, updateDealStatus, getAllDeals, getUserDeals, updateDealPaymentStatus } = require('../controllers/dealController');
const { getAllServices, getServiceBySlug, getAdminServices, createService, updateService, deleteService } = require('../controllers/serviceController');
const { subscribe, unsubscribe } = require('../controllers/pushController');
const { sendContactEmail } = require('../controllers/contactController');
const { getTestimonials, createTestimonial, updateTestimonial, deleteTestimonial, uploadTestimonialImage, deleteTestimonialImage } = require('../controllers/testimonialController');
const { getHomeVideo, updateHomeVideo } = require('../controllers/homeVideoController');

const uploadFields = upload.fields([
  { name: 'banner', maxCount: 1 },
  { name: 'images', maxCount: 10 },
  { name: 'dashboardImage', maxCount: 1 }
]);

const processFormData = upload.none(); // Use .none() since we're only handling text fields

const validateImageCount = (req, res, next) => {
  if (!req.files?.images || req.files.images.length < 2) {
      return res.status(400).json({
          success: false,
          message: 'Please upload at least 2 images'
      });
  }
  next();
};
router.get('/', (req,res)=> res.status(200).json({message:'success'}));
// Channels — public routes with caching
router.get('/channels/demanding', cache(300), responseCache(300), demandingChannel);  // 5 min cache
router.get('/channels', cache(300), responseCache(300), getChannels);                  // 5 min cache
router.post('/channels/filter', getChannels);                      // POST route for body filters
router.get('/channels/username/:username', cache(300), responseCache(300), getChannelByUsername); // fetch by username/slug
router.get('/channels/:id', cache(300), getChannel);               // 5 min cache (kept for backward compat)
router.post('/auth/signup',signup);
router.post('/auth/login', login);
router.post('/auth/google', googleLogin);

// Create a new channel
router.post('/channels', uploadFields,validateImageCount, auth, createChannel);
router.get('/my-channels', auth,getChannelsBySeller);

// Update a channel
router.put('/channels/:id', uploadFields, auth, updateChannel);

// Delete a channel
router.delete('/channels/:id', auth, deleteChannel);

// Get channels by status
router.get('/channels/status/:status', getChannelsByStatus);

// Admin: Get all channels for a specific user
router.get('/admin/users/:userId/channels', auth, getAdminUserChannels);

// Admin: Approve or reject a channel
router.patch('/admin/channels/:id/approve', auth, approveChannel);
router.patch('/admin/channels/:id/reject', auth, rejectChannel);
router.patch('/admin/channels/:id/toggle-visibility', auth, toggleChannelVisibility);
router.patch('/admin/channels/:id/toggle-sold', auth, toggleChannelSold);

// Search channels
router.get('/channels/search', searchChannels);

// Route to get the cart for the authenticated user
router.get('/cart', auth, getCart);

// Route to add an item to the cart
router.post('/cart/add', auth, addToCart);

// Route to remove an item from the cart
router.delete('/cart/remove/:channelId', auth, removeFromCart);

// Route to update the quantity of an item in the cart
router.put('/cart/update/:channelId', auth, updateCartItem);

// Route to clear the entire cart
router.delete('/cart/clear', auth, clearCart);

router.get('/profile/contact', auth, getContactNumbers);
router.put('/profile/contact', auth, saveContactNumbers);
router.get('/profile', auth, getUserProfile);
router.put('/profile', auth, updateUserProfile);
router.post('/profile/avatar', auth, upload.single('avatar'), uploadAvatar);
router.put('/changePassword', auth, changePassword);
router.get('/profile/check-username/:username', auth, checkUsernameAvailability);
router.get('/users/profile/:username', getPublicUserProfile);

router.get('/users', auth, getAllUsers);
router.get('/users/:userId', auth, getUser);
router.put('/users/:userId/role', auth, updateUserRole);
router.put('/users/:userId/admin-update', auth, adminUpdateUser);
router.delete('/users/:userId', auth, deleteUser);

// Sitemap
router.get('/sitemap.xml', getSitemap);

// Blogs — public routes with caching
router.get('/blogs', cache(3600), responseCache(300), getBlogs);       // 1 hour cache
router.get('/blogs/:id', cache(1800), getBlog);    // 30 min cache
router.post('/blogs/:id/views', incrementBlogViews);
router.get('/admin/blogs', auth, getAllBlogs);
router.post('/admin/blogs', auth, createBlog);
router.post('/admin/blogs/upload-image', auth, upload.single('image'), uploadBlogImage);
router.delete('/admin/blogs/delete-image', auth, deleteBlogImage);
router.put('/admin/blogs/:id', auth, updateBlog);
router.delete('/admin/blogs/:id', auth, deleteBlog);

// YouTube Channel Info — auto-fill form from YouTube link / ID / handle
// Requires auth so only logged-in users can consume API quota
router.get('/youtube/channel-info', auth, getChannelInfo);

// Chat
router.get('/chat', auth, getChatThread);
router.get('/chat/unread', auth, getUnreadCount); // Unread count
router.post('/chat/upload', auth, upload.single('image'), uploadChatImage);
router.put('/chat/phone', auth, saveChatPhone);
router.get('/admin/chats', auth, requireChatAdmin, getAllThreads);
router.get('/admin/chats/:threadId', auth, requireChatAdmin, getThreadById);
router.get('/admin/chats/user/:userId', auth, requireChatAdmin, getThreadByUserId);

// Deals
router.post('/admin/deals', auth, createDeal);
router.get('/admin/deals', auth, getAllDeals);
router.patch('/admin/deals/:id/payment', auth, updateDealPaymentStatus);
router.patch('/deals/:id/status', auth, updateDealStatus);
router.get('/deals', auth, getUserDeals);

// Services — public
router.get('/services', cache(60), responseCache(300), getAllServices);
router.get('/services/:slug', cache(60), responseCache(300), getServiceBySlug);

// Contact Form
router.post('/contact', sendContactEmail);

// Services — admin
router.get('/admin/services', auth, getAdminServices);
router.post('/admin/services', auth, upload.any(), createService);
router.put('/admin/services/:id', auth, upload.any(), updateService);
router.delete('/admin/services/:id', auth, deleteService);

// Push Notifications
router.post('/push/subscribe', auth, subscribe);
router.post('/push/unsubscribe', auth, unsubscribe);

// Testimonials
router.get('/testimonials', cache(3600), responseCache(300), getTestimonials); // 1 hour cache for public
router.get('/admin/testimonials', auth, getTestimonials); // No cache for admin
router.post('/admin/testimonials', auth, createTestimonial);
router.put('/admin/testimonials/:id', auth, updateTestimonial);
router.delete('/admin/testimonials/:id', auth, deleteTestimonial);
router.post('/admin/testimonials/upload-image', auth, upload.single('image'), uploadTestimonialImage);
router.delete('/admin/testimonials/delete-image', auth, deleteTestimonialImage);

// Home Video
router.get('/home-video', cache(60), responseCache(300), getHomeVideo);
router.put('/admin/home-video', auth, updateHomeVideo);

module.exports = router;