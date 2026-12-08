import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'
import ReserveView from '@/views/ReserveView.vue'
import MyReservationsView from '@/views/MyReservationsView.vue'
import AdminView from '@/views/AdminView.vue'

export default createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/reserve', name: 'reserve', component: ReserveView },
    { path: '/my', name: 'my', component: MyReservationsView },
    { path: '/admin', name: 'admin', component: AdminView }
  ],
  scrollBehavior: () => ({ top: 0 })
})
