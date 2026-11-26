import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import StageListView from '../views/StageListView.vue'
import NProgress from 'nprogress'
import 'nprogress/nprogress.css' // Import css

NProgress.configure({ showSpinner: false }); // Optional: Turn off spinner

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
        {
            path: '/',
            name: 'home',
            component: HomeView
        },
        {
            path: '/stages',
            name: 'stages',
            component: StageListView
        },
        {
            path: '/register',
            name: 'register',
            component: () => import('../views/RegisterView.vue')
        },
        {
            path: '/login',
            name: 'login',
            component: () => import('../views/LoginView.vue')
        },
        {
            path: '/dashboard/student',
            name: 'student-dashboard',
            component: () => import('../views/StudentDashboard.vue')
        },
        {
            path: '/dashboard/doctor',
            name: 'doctor-dashboard',
            component: () => import('../views/DoctorDashboard.vue')
        },
        {
            path: '/hospitals',
            name: 'hospitals',
            component: () => import('../views/HospitalsView.vue')
        },
        {
            path: '/about',
            name: 'about',
            component: () => import('../views/AboutView.vue')
        },
        {
            path: '/dashboard/admin',
            name: 'admin-dashboard',
            component: () => import('../views/AdminDashboard.vue')
        }
    ]
})

// Navigation Guard
router.beforeEach((to, from, next) => {
    NProgress.start();
    const publicPages = ['/', '/login', '/register', '/about', '/stages', '/hospitals'];
    const authRequired = !publicPages.includes(to.path);
    const loggedIn = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user'));

    // 1. Redirect to login if page requires auth and user is not logged in
    if (authRequired && !loggedIn) {
        return next('/login');
    }

    // 2. Redirect to home/dashboard if user is logged in and tries to access login/register
    if (loggedIn && (to.path === '/login' || to.path === '/register')) {
        if (user.role === 'ADMIN') return next('/dashboard/admin');
        if (user.role === 'MEDECIN') return next('/dashboard/doctor');
        return next('/dashboard/student');
    }

    // 3. Role-based access control
    if (loggedIn && to.path.startsWith('/dashboard/')) {
        if (to.path.includes('admin') && user.role !== 'ADMIN') {
            return next('/'); // or unauthorized page
        }
        if (to.path.includes('doctor') && user.role !== 'MEDECIN') {
            return next('/');
        }
        if (to.path.includes('student') && user.role !== 'ETUDIANT') {
            return next('/');
        }
    }

    next();
});


router.afterEach(() => {
    NProgress.done();
});


export default router
