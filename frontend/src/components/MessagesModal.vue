<script setup>
import { ref, onMounted, watch, defineEmits } from 'vue'
import axios from '../utils/axios'

const props = defineProps({
  show: Boolean,
  show: Boolean,
  userId: Number,
  initialTargetUser: Object
})

const emit = defineEmits(['close', 'unreadCountChange'])

const conversations = ref([])
const activeConversation = ref(null)
const messages = ref([])
const newMessage = ref('')
const loading = ref(false)

let refreshInterval = null

const fetchConversations = async () => {
  if (!props.userId) return
  
  try {
    const response = await axios.get(`/messages/conversations/${props.userId}`)
    conversations.value = response.data
    
    // Calculate total unread
    const totalUnread = conversations.value.reduce((sum, conv) => sum + conv.unread_count, 0)
    emit('unreadCountChange', totalUnread)
  } catch (error) {
    console.error('Error fetching conversations:', error)
  }
}

const fetchMessages = async () => {
  if (!activeConversation.value) return
  
  try {
    const response = await axios.get(
      `/messages/conversation/${activeConversation.value.other_user_id}`,
      { params: { currentUserId: props.userId } }
    )
    messages.value = response.data
    
    // Mark as read
    await axios.put(
      `/messages/mark-read-from/${activeConversation.value.other_user_id}`,
      null,
      { params: { currentUserId: props.userId } }
    )
    
    // Scroll to bottom
    setTimeout(scrollToBottom, 100)
  } catch (error) {
    console.error('Error fetching messages:', error)
  }
}


const deleteMessage = async (msgId) => {
    if (!confirm('Supprimer ce message ?')) return;
    try {
        await axios.put(`/messages/${msgId}/delete`, { currentUserId: props.userId });
        messages.value = messages.value.filter(m => m.id_message !== msgId);
        fetchConversations();
    } catch (err) {
        console.error('Error deleting message:', err);
    }
}

const reactToMessage = async (msgId, reaction) => {
    const msg = messages.value.find(m => m.id_message === msgId);
    const newReaction = msg.reaction === reaction ? null : reaction;
    msg.reaction = newReaction;
    
    try {
        await axios.put(`/messages/${msgId}/react`, { reaction: newReaction });
    } catch (err) {
        console.error('Error reacting:', err);
        msg.reaction = msg.reaction === reaction ? null : reaction; 
    }
}

const sendMessage = async () => {
  if (!newMessage.value.trim() || !activeConversation.value) return

  
  loading.value = true
  try {
    await axios.post('/messages', {
      id_expediteur: props.userId,
      id_destinataire: activeConversation.value.other_user_id,
      contenu: newMessage.value
    })
    
    newMessage.value = ''
    await fetchMessages()
    await fetchConversations()
  } catch (error) {
    console.error('Error sending message:', error)
  } finally {
    loading.value = false
  }
}

const selectConversation = (conv) => {
  activeConversation.value = conv
  fetchMessages()
}

const scrollToBottom = () => {
  const container = document.getElementById('messages-container')
  if (container) {
    container.scrollTop = container.scrollHeight
  }
}

watch(() => props.show, (newVal) => {
  if (newVal) {
    fetchConversations()
    // Refresh every 5 seconds when open
    refreshInterval = setInterval(() => {
      fetchConversations()
      if (activeConversation.value) {
        fetchMessages()
      }
    }, 5000)

    // Handle initial target user
    if (props.initialTargetUser) {
        // Wait for conversations to load then select
        // Since fetchConversations is async, we can chain or wait.
        // But fetchConversations was called above without await.
        // We should probably modify fetchConversations to return data or promise.
        fetchConversations().then(() => {
            const targetId = props.initialTargetUser.id
            const existing = conversations.value.find(c => c.other_user_id === targetId)
            
            if (existing) {
                activeConversation.value = existing
                fetchMessages()
            } else {
                // Create temporary conversation
                activeConversation.value = {
                    other_user_id: targetId,
                    nom: props.initialTargetUser.nom || 'Docteur',
                    prenom: props.initialTargetUser.prenom || '',
                    unread_count: 0
                }
                messages.value = []
            }
        })
    }

  } else {
    if (refreshInterval) {
      clearInterval(refreshInterval)
    }
  }
})

onMounted(() => {
  if (props.show) {
    fetchConversations()
  }
})
</script>

<template>
  <Transition name="modal">
    <div v-if="show" class="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-black/30 backdrop-blur-md" @click="$emit('close')"></div>
      
      <div class="bg-white rounded-2xl shadow-xl w-full max-w-4xl h-[600px] flex flex-col overflow-hidden relative z-10 animate-in zoom-in-50 duration-200">
    
    <!-- Header -->
    <div class="flex justify-between items-center p-6">
      <h2 class="text-2xl font-bold text-gray-900">Messages</h2>
      <button @click="emit('close')" class="text-gray-400 hover:text-gray-600">
        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
        </svg>
      </button>
    </div>

    <!-- Main Content -->
    <div class="flex flex-1 overflow-hidden">
      
      <!-- Conversations List -->
      <div class="w-1/3 overflow-y-auto bg-gradient-to-b from-white to-gray-50">
        <div v-if="conversations.length === 0" class="p-8 text-center">
          <div class="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
            <svg class="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/>
            </svg>
          </div>
          <p class="text-gray-500 font-medium">Aucune conversation</p>
        </div>
        <div 
          v-for="conv in conversations" 
          :key="conv.other_user_id"
          @click="selectConversation(conv)"
          :class="[
            'p-4 cursor-pointer transition-all duration-200',
            activeConversation?.other_user_id === conv.other_user_id 
              ? 'bg-gradient-to-r from-emerald-50 to-emerald-100/50 border-l-4 border-l-emerald-500' 
              : 'hover:bg-gray-50'
          ]"
        >
          <div class="flex items-center gap-3">
            <!-- Doctor Avatar Circle -->
            <div class="relative flex-shrink-0">
              <div class="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-bold text-sm shadow-md">
                {{ (conv.prenom?.charAt(0) || '') + (conv.nom?.charAt(0) || '') }}
              </div>
              <!-- Online Status Indicator -->
              <div class="absolute bottom-0 right-0 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full"></div>
            </div>
            
            <div class="flex-1 min-w-0">
              <div class="flex items-center justify-between mb-1">
                <div class="font-semibold text-gray-900 truncate">
                  Dr. {{ conv.nom }} {{ conv.prenom }}
                </div>
                <span v-if="conv.unread_count > 0" class="ml-2 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white text-xs font-bold px-2 py-1 rounded-full shadow-sm">
                  {{ conv.unread_count }}
                </span>
              </div>
              <p class="text-sm text-gray-600 truncate">{{ conv.last_message }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Chat Area -->
      <div class="flex-1 flex flex-col">
        <div v-if="!activeConversation" class="flex-1 flex items-center justify-center text-gray-400">
          Sélectionnez une conversation
        </div>
        
        <template v-else>
          <!-- Chat Header -->
          <div class="p-4 bg-gradient-to-r from-white to-gray-50">
            <div class="flex items-center gap-3">
              <!-- Doctor Avatar -->
              <div class="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-bold text-sm shadow-md">
                {{ (activeConversation.prenom?.charAt(0) || '') + (activeConversation.nom?.charAt(0) || '') }}
              </div>
              <div>
                <div class="font-semibold text-gray-900">
                  Dr. {{ activeConversation.nom }} {{ activeConversation.prenom }}
                </div>
                <div class="text-xs text-emerald-600 flex items-center gap-1">
                  <div class="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                  En ligne
                </div>
              </div>
            </div>
          </div>

          <div id="messages-container" class="flex-1 overflow-y-auto p-4 space-y-6 bg-gradient-to-b from-gray-50/50 to-white">>
            <div 
              v-for="msg in messages" 
              :key="msg.id_message"
              class="flex group/msg w-full"
              :class="msg.id_expediteur === userId ? 'justify-end' : 'justify-start'"
            >
              <div class="flex items-end gap-2 max-w-[70%]" :class="msg.id_expediteur === userId ? 'flex-row-reverse' : ''">
                  <!-- Message Bubble Container -->
                  <div class="flex flex-col items-end">
                      <div 
                        class="px-4 py-2 shadow-sm text-sm relative transition-all duration-200"
                        :class="[
                          msg.id_expediteur === userId 
                            ? 'bg-gradient-to-br from-emerald-500 to-emerald-600 text-white rounded-2xl rounded-tr-none' 
                            : 'bg-white text-gray-800 border border-gray-100 rounded-2xl rounded-tl-none hover:shadow-md'
                        ]"
                      >
                        <p class="leading-relaxed">{{ msg.contenu }}</p>
                        
                        <!-- Timestamp inside bubble -->
                        <div class="flex items-center justify-end mt-1 select-none">
                           <span class="text-[10px] opacity-70">{{ new Date(msg.date_envoi).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) }}</span>
                        </div>
    
                        <!-- Reactions Badge -->
                        <div 
                          v-if="msg.reaction" 
                          class="absolute -bottom-2 bg-white rounded-full p-0.5 shadow-sm text-sm border border-gray-100 transform scale-110 z-10"
                          :class="msg.id_expediteur === userId ? '-left-2' : '-right-2'"
                        >
                            {{ msg.reaction }}
                        </div>
                      </div>

                      <!-- Read Status (Outside & Below) -->
                      <div v-if="msg.id_expediteur === userId && msg.lu" class="text-[10px] font-medium text-gray-400 mt-1 mr-1">
                          Vu
                      </div>
                  </div>

                   <!-- Actions -->
                   <div class="opacity-0 group-hover/msg:opacity-100 transition-opacity flex gap-1 items-center bg-white rounded-full shadow-sm border border-gray-100 px-1 py-0.5 transform scale-90">
                       <!-- Delete (Only Sender) -->
                       <button 
                         v-if="msg.id_expediteur === userId"
                         @click="deleteMessage(msg.id_message)"
                         class="p-1 hover:bg-gray-100 rounded-full text-gray-400 hover:text-red-500 transition-colors"
                         title="Supprimer"
                       >
                           <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                       </button>

                       <!-- React (Both) -->
                       <button 
                         @click="reactToMessage(msg.id_message, '❤️')"
                         class="p-1 hover:bg-gray-100 rounded-full transition-colors"
                         :class="msg.reaction === '❤️' ? 'text-red-500' : 'text-gray-400 hover:text-red-500'"
                       >
                           <svg class="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clip-rule="evenodd"/></svg>
                       </button>
                       <button 
                         @click="reactToMessage(msg.id_message, '👍')"
                         class="p-1 hover:bg-gray-100 rounded-full transition-colors"
                         :class="msg.reaction === '👍' ? 'text-blue-500' : 'text-gray-400 hover:text-blue-500'"
                       >
                           <svg class="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20"><path d="M2 10.5a1.5 1.5 0 113 0v6a1.5 1.5 0 01-3 0v-6zM6 10.333v5.43a2 2 0 001.106 1.79l.05.025A4 4 0 008.943 18h5.416a2 2 0 001.962-1.608l1.2-6A2 2 0 0015.56 8H12V4a2 2 0 00-2-2 1 1 0 00-1 1v.667a4 4 0 01-.8 2.4L6.8 7.933a4 4 0 00-.8 2.4z"/></svg>
                       </button>
                   </div>
              </div>
            </div>
          </div>

          <!-- Input -->
          <div class="p-4 bg-white">
            <form @submit.prevent="sendMessage" class="flex gap-3">
              <input 
                v-model="newMessage"
                type="text"
                placeholder="Tapez votre message..."
                class="flex-1 px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
              />
              <button 
                type="submit"
                :disabled="!newMessage.trim() || loading"
                class="px-6 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white rounded-xl font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg transform hover:scale-105"
              >
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/>
                </svg>
              </button>
            </form>
          </div>
        </template>
      </div>
    </div>
    </div>
  </div>
  </Transition>
</template>
