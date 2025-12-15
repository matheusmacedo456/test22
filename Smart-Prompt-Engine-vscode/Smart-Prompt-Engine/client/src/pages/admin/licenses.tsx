import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Key, Search, Copy, Check } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import { TableSkeleton } from "@/components/loading-state";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { LicenseWithDetails, SafeUser, Product } from "@shared/schema";
import { format } from "date-fns";

const licenseFormSchema = z.object({
  userId: z.string().min(1, "User is required"),
  productId: z.string().min(1, "Product is required"),
  expiresAt: z.string().optional(),
  active: z.boolean(),
});

type LicenseFormValues = z.infer<typeof licenseFormSchema>;

export default function AdminLicensesPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingLicense, setEditingLicense] = useState<LicenseWithDetails | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const { toast } = useToast();

  const { data: licenses, isLoading } = useQuery<LicenseWithDetails[]>({
    queryKey: ["/api/admin/licenses"],
  });

  const { data: users } = useQuery<SafeUser[]>({
    queryKey: ["/api/admin/users"],
  });

  const { data: products } = useQuery<Product[]>({
    queryKey: ["/api/admin/products"],
  });

  const form = useForm<LicenseFormValues>({
    resolver: zodResolver(licenseFormSchema),
    defaultValues: {
      userId: "",
      productId: "",
      expiresAt: "",
      active: true,
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: LicenseFormValues) => apiRequest("POST", "/api/admin/licenses", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/licenses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({ title: "License created", description: "The license has been created successfully." });
      setIsDialogOpen(false);
      form.reset();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create license.", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: LicenseFormValues & { id: string }) => 
      apiRequest("PATCH", `/api/admin/licenses/${data.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/licenses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({ title: "License updated", description: "The license has been updated successfully." });
      setIsDialogOpen(false);
      setEditingLicense(null);
      form.reset();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update license.", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/admin/licenses/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/licenses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({ title: "License deleted", description: "The license has been deleted successfully." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete license.", variant: "destructive" });
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      apiRequest("PATCH", `/api/admin/licenses/${id}/status`, { active }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/licenses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({ title: "Status updated", description: "License status has been updated." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update status.", variant: "destructive" });
    },
  });

  const handleOpenCreate = () => {
    setEditingLicense(null);
    form.reset({ userId: "", productId: "", expiresAt: "", active: true });
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (license: LicenseWithDetails) => {
    setEditingLicense(license);
    form.reset({ 
      userId: license.userId, 
      productId: license.productId, 
      expiresAt: license.expiresAt ? new Date(license.expiresAt).toISOString().slice(0, 16) : "",
      active: license.active 
    });
    setIsDialogOpen(true);
  };

  const onSubmit = (values: LicenseFormValues) => {
    if (editingLicense) {
      updateMutation.mutate({ ...values, id: editingLicense.id });
    } else {
      createMutation.mutate(values);
    }
  };

  const copyKey = async (key: string) => {
    await navigator.clipboard.writeText(key);
    setCopiedKey(key);
    toast({ title: "Copied", description: "License key copied to clipboard." });
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const filteredLicenses = licenses?.filter(license => 
    license.key.toLowerCase().includes(searchQuery.toLowerCase()) ||
    license.user?.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    license.product?.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex flex-col flex-1">
      <PageHeader 
        title="Licenses" 
        description="Manage license keys and access"
        actions={
          <Button onClick={handleOpenCreate} data-testid="button-add-license">
            <Plus className="w-4 h-4 mr-2" />
            Generate License
          </Button>
        }
      />
      
      <main className="flex-1 p-6 overflow-auto">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search licenses..."
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              data-testid="input-search-licenses"
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Key className="w-5 h-5" />
                All Licenses ({filteredLicenses?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <TableSkeleton rows={5} columns={6} />
              ) : filteredLicenses && filteredLicenses.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>License Key</TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead>Expires</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredLicenses.map((license) => (
                      <TableRow key={license.id} data-testid={`row-license-${license.id}`}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <code className="font-mono text-xs bg-muted px-2 py-1 rounded">
                              {license.key.substring(0, 16)}...
                            </code>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              onClick={() => copyKey(license.key)}
                              data-testid={`button-copy-key-${license.id}`}
                            >
                              {copiedKey === license.key ? (
                                <Check className="w-3 h-3 text-green-500" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </Button>
                          </div>
                        </TableCell>
                        <TableCell>{license.user?.email || "Unknown"}</TableCell>
                        <TableCell>{license.product?.name || "Unknown"}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {license.expiresAt 
                            ? format(new Date(license.expiresAt), "MMM d, yyyy")
                            : "Never"
                          }
                        </TableCell>
                        <TableCell>
                          <StatusBadge active={license.active} expiredAt={license.expiresAt} />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toggleStatusMutation.mutate({ id: license.id, active: !license.active })}
                              data-testid={`button-toggle-license-${license.id}`}
                            >
                              {license.active ? "Revoke" : "Activate"}
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleOpenEdit(license)}
                              data-testid={`button-edit-license-${license.id}`}
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  data-testid={`button-delete-license-${license.id}`}
                                >
                                  <Trash2 className="w-4 h-4 text-destructive" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete License</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Are you sure you want to delete this license? This action cannot be undone.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => deleteMutation.mutate(license.id)}
                                    className="bg-destructive text-destructive-foreground"
                                  >
                                    Delete
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <EmptyState
                  icon={Key}
                  title="No licenses found"
                  description="Get started by generating your first license key."
                  action={{ label: "Generate License", onClick: handleOpenCreate }}
                />
              )}
            </CardContent>
          </Card>
        </div>
      </main>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingLicense ? "Edit License" : "Generate License"}</DialogTitle>
            <DialogDescription>
              {editingLicense ? "Update license details below." : "Fill in the details to generate a new license key."}
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="userId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>User</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-license-user">
                          <SelectValue placeholder="Select user" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {users?.filter(u => u.role === "client").map((user) => (
                          <SelectItem key={user.id} value={user.id}>
                            {user.email}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="productId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Product</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-license-product">
                          <SelectValue placeholder="Select product" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {products?.map((product) => (
                          <SelectItem key={product.id} value={product.id}>
                            {product.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="expiresAt"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Expiration Date (optional)</FormLabel>
                    <FormControl>
                      <Input 
                        type="datetime-local"
                        data-testid="input-license-expiration"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="active"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-3">
                    <div className="space-y-0.5">
                      <FormLabel>Active</FormLabel>
                      <p className="text-sm text-muted-foreground">
                        Inactive licenses don't grant access
                      </p>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-license-active"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button 
                  type="submit" 
                  disabled={createMutation.isPending || updateMutation.isPending}
                  data-testid="button-save-license"
                >
                  {editingLicense ? "Update" : "Generate"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
