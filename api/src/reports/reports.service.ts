import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  async list({ dateFrom, dateTo }: { dateFrom?: string; dateTo?: string }) {
    const where: any = {};
    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) where.createdAt.gte = new Date(dateFrom);
      if (dateTo) where.createdAt.lte = new Date(dateTo);
    }

    const orders = await this.prisma.order.findMany({
      where,
      include: {
        items: {
          include: {
            product: {
              include: {
                category: true,
                seller: { select: { id: true, sellerProfile: { select: { storeName: true } } } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const users = await this.prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    const sellers = await this.prisma.sellerProfile.findMany({
      include: { user: true },
      orderBy: { createdAt: 'desc' },
    });

    // Sales by day (last 30 days)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const salesByDay: Array<{ date: string; revenue: number; orders: number }> = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().split('T')[0];
      let revenue = 0;
      let orderCount = 0;
      for (const o of orders) {
        const oDate = new Date(o.createdAt).toISOString().split('T')[0];
        if (oDate === key) {
          revenue += Number(o.total);
          orderCount += 1;
        }
      }
      salesByDay.push({ date: key, revenue, orders: orderCount });
    }

    // Sales by week (last 12 weeks)
    const salesByWeek: Array<{ week: string; revenue: number; orders: number }> = [];
    for (let i = 11; i >= 0; i--) {
      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - i * 7);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 6);
      const key = `${weekStart.toISOString().split('T')[0]} to ${weekEnd.toISOString().split('T')[0]}`;
      let revenue = 0;
      let orderCount = 0;
      for (const o of orders) {
        const oDate = new Date(o.createdAt);
        if (oDate >= weekStart && oDate <= weekEnd) {
          revenue += Number(o.total);
          orderCount += 1;
        }
      }
      salesByWeek.push({ week: key, revenue, orders: orderCount });
    }

    // Sales by month (last 12 months)
    const salesByMonth: Array<{ month: string; revenue: number; orders: number }> = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const key = d.toISOString().split('T')[0].slice(0, 7);
      let revenue = 0;
      let orderCount = 0;
      for (const o of orders) {
        const oDate = new Date(o.createdAt);
        if (oDate.getFullYear() === d.getFullYear() && oDate.getMonth() === d.getMonth()) {
          revenue += Number(o.total);
          orderCount += 1;
        }
      }
      salesByMonth.push({ month: key, revenue, orders: orderCount });
    }

    // Revenue by category
    const categoryRevenue = new Map<string, number>();
    for (const o of orders) {
      for (const item of o.items) {
        const catName = item.product?.category?.name || 'Uncategorized';
        const rev = Number(item.price) * item.quantity;
        categoryRevenue.set(catName, (categoryRevenue.get(catName) || 0) + rev);
      }
    }
    const revenueByCategory = Array.from(categoryRevenue.entries())
      .map(([category, revenue]) => ({ category, revenue }))
      .sort((a, b) => b.revenue - a.revenue);

    // Top products
    const productRevenue = new Map<string, { name: string; revenue: number; units: number }>();
    for (const o of orders) {
      for (const item of o.items) {
        const pid = item.productId;
        const existing = productRevenue.get(pid);
        const rev = Number(item.price) * item.quantity;
        if (existing) {
          existing.revenue += rev;
          existing.units += item.quantity;
        } else {
          productRevenue.set(pid, {
            name: item.product?.name || 'Unknown',
            revenue: rev,
            units: item.quantity,
          });
        }
      }
    }
    const topProducts = Array.from(productRevenue.entries())
      .map(([id, data]) => ({ id, ...data }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    // Top sellers
    const sellerRevenue = new Map<string, { storeName: string; revenue: number; orders: number }>();
    for (const o of orders) {
      for (const item of o.items) {
        const sellerId = item.product?.seller?.id;
        if (!sellerId) continue;
        const storeName = item.product?.seller?.sellerProfile?.storeName || 'Unknown';
        const rev = Number(item.price) * item.quantity;
        const existing = sellerRevenue.get(sellerId);
        if (existing) {
          existing.revenue += rev;
          existing.orders += 1;
        } else {
          sellerRevenue.set(sellerId, { storeName, revenue: rev, orders: 1 });
        }
      }
    }
    const topSellers = Array.from(sellerRevenue.entries())
      .map(([id, data]) => ({ id, ...data }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    // New users by day (last 30 days)
    const newUsersByDay: Array<{ date: string; count: number }> = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().split('T')[0];
      let count = 0;
      for (const u of users) {
        const uDate = new Date(u.createdAt).toISOString().split('T')[0];
        if (uDate === key) count += 1;
      }
      newUsersByDay.push({ date: key, count });
    }

    const totalSales = orders.reduce((sum, o) => sum + Number(o.total), 0);
    const totalOrders = orders.length;
    const totalUsers = users.length;
    const activeSellers = sellers.filter((s) => s.status === 'APPROVED').length;

    return {
      totalSales,
      totalOrders,
      totalUsers,
      activeSellers,
      salesByDay,
      salesByWeek,
      salesByMonth,
      revenueByCategory,
      topProducts,
      topSellers,
      newUsersByDay,
      dateRange: { dateFrom, dateTo },
    };
  }
}
