import { useQuery } from "@tanstack/react-query";
import { Users, Package, Key, Shield } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { StatCardsSkeleton } from "@/components/loading-state";
import { StatusBadge, RoleBadge } from "@/components/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { SafeUser, Product, LicenseWithDetails } from "@shared/schema";

interface DashboardStats {
  totalUsers: number;
  activeUsers: number;
  totalProducts: number;
  activeProducts: number;
  totalLicenses: number;
  activeLicenses: number;
}

export default function AdminDashboard() {
  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/admin/stats"],
  });

  const { data: recentUsers } = useQuery<SafeUser[]>({
    queryKey: ["/api/admin/users", "recent"],
  });

  const { data: recentLicenses } = useQuery<LicenseWithDetails[]>({
    queryKey: ["/api/admin/licenses", "recent"],
  });

  return (
    <div className="flex flex-col flex-1">
      <PageHeader 
        title="Dashboard" 
        description="Overview of your VIP platform"
      />
      
      <main className="flex-1 p-6 overflow-auto">
        <div className="max-w-7xl mx-auto space-y-6">
          {statsLoading ? (
            <StatCardsSkeleton />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                title="Total Users"
                value={stats?.totalUsers || 0}
                description={`${stats?.activeUsers || 0} active`}
                icon={Users}
              />
              <StatCard
                title="Products"
                value={stats?.totalProducts || 0}
                description={`${stats?.activeProducts || 0} active`}
                icon={Package}
              />
              <StatCard
                title="Licenses"
                value={stats?.totalLicenses || 0}
                description={`${stats?.activeLicenses || 0} active`}
                icon={Key}
              />
              <StatCard
                title="Security Status"
                value="Secure"
                description="JWT + HTTP-only cookies"
                icon={Shield}
              />
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Recent Users</CardTitle>
                <CardDescription>Latest registered users</CardDescription>
              </CardHeader>
              <CardContent>
                {recentUsers && recentUsers.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Email</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {recentUsers.slice(0, 5).map((user) => (
                        <TableRow key={user.id} data-testid={`row-user-${user.id}`}>
                          <TableCell className="font-medium">{user.email}</TableCell>
                          <TableCell><RoleBadge role={user.role} /></TableCell>
                          <TableCell><StatusBadge active={user.active} /></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    No users yet
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Recent Licenses</CardTitle>
                <CardDescription>Latest issued licenses</CardDescription>
              </CardHeader>
              <CardContent>
                {recentLicenses && recentLicenses.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Key</TableHead>
                        <TableHead>Product</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {recentLicenses.slice(0, 5).map((license) => (
                        <TableRow key={license.id} data-testid={`row-license-${license.id}`}>
                          <TableCell className="font-mono text-xs">
                            {license.key.substring(0, 12)}...
                          </TableCell>
                          <TableCell>{license.product?.name || "Unknown"}</TableCell>
                          <TableCell>
                            <StatusBadge active={license.active} expiredAt={license.expiresAt} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    No licenses issued yet
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
