import { PrismaClient } from "@prisma/client"

const globalForPrisma = global as unknown as { prisma: PrismaClient }

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query"] : [],
  })

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma

// Database operations helper
export const db = {
  // Users
  async getUser(id: string) {
    return prisma.user.findUnique({ where: { id } })
  },

  async getUserByEmail(email: string) {
    return prisma.user.findUnique({ where: { email } })
  },

  async createUser(data: any) {
    return prisma.user.create({ data })
  },

  async updateUser(id: string, data: any) {
    return prisma.user.update({ where: { id }, data })
  },

  // Conversations
  async getConversations(organizationId: string, filters?: any) {
    const where: any = { organizationId }
    if (filters?.status) where.status = filters.status
    if (filters?.assignedToId) where.assignedToId = filters.assignedToId
    
    return prisma.conversation.findMany({
      where,
      orderBy: { lastMessageAt: "desc" },
      skip: filters?.skip || 0,
      take: filters?.take || 20,
      include: { assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } } },
    })
  },

  async getConversation(id: string, organizationId: string) {
    return prisma.conversation.findFirst({
      where: { id, organizationId },
      include: { messages: { orderBy: { createdAt: "asc" } }, assignedTo: true },
    })
  },

  async createConversation(data: any) {
    return prisma.conversation.create({ data })
  },

  async updateConversation(id: string, data: any) {
    return prisma.conversation.update({ where: { id }, data })
  },

  // Messages
  async createMessage(data: any) {
    return prisma.message.create({ data })
  },

  async getMessages(conversationId: string) {
    return prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: "asc" },
    })
  },

  // Knowledge Base
  async getKnowledgeItems(organizationId: string) {
    return prisma.knowledgeItem.findMany({
      where: { organizationId, isActive: true },
      orderBy: { order: "asc" },
    })
  },

  async createKnowledgeItem(data: any) {
    return prisma.knowledgeItem.create({ data })
  },

  async updateKnowledgeItem(id: string, data: any) {
    return prisma.knowledgeItem.update({ where: { id }, data })
  },

  async deleteKnowledgeItem(id: string) {
    return prisma.knowledgeItem.delete({ where: { id } })
  },

  // Organization
  async getOrganization(id: string) {
    return prisma.organization.findUnique({ where: { id } })
  },

  async createOrganization(data: any) {
    return prisma.organization.create({ data })
  },
}
