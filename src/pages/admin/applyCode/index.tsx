import React, { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Loader2, Plus, Copy, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth';
import type { ApplyCode, ApplyCodesResponse } from '@/lib/api-types';

const AdminApplyCodePage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [codes, setCodes] = useState<ApplyCode[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [filterUsed, setFilterUsed] = useState<string>('all');

  // Create dialog
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [createCode, setCreateCode] = useState('');

  // Batch dialog
  const [showBatchDialog, setShowBatchDialog] = useState(false);
  const [batchCount, setBatchCount] = useState('10');
  const [batchCodes, setBatchCodes] = useState<string[]>([]);
  const [showBatchResultDialog, setShowBatchResultDialog] = useState(false);

  // Delete dialog
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleteCode, setDeleteCode] = useState('');

  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

  // Check if user is admin
  useEffect(() => {
    if (!loading && (!user || !(user as any).is_admin)) {
      toast.error('需要管理员权限');
      navigate('/');
    }
  }, [user, loading, navigate]);

  // Fetch apply codes
  const fetchCodes = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
      });

      if (filterUsed !== 'all') {
        params.append('used', filterUsed);
      }

      const response = await fetch(`${API_BASE_URL}/apply/codes?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('获取申请码列表失败');
      }

      const data: ApplyCodesResponse = await response.json();
      setCodes(data.codes);
      setTotalPages(data.pagination.totalPages);
      setTotal(data.pagination.total);
    } catch (error: any) {
      console.error('Failed to fetch apply codes:', error);
      toast.error(error.message || '获取申请码列表失败');
      setCodes([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCodes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, filterUsed]);

  // Create single code
  const handleCreate = async () => {
    try {
      const token = localStorage.getItem('token');
      const body: any = {};
      if (createCode.trim()) body.code = createCode.trim();

      const response = await fetch(`${API_BASE_URL}/apply/codes`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || '创建失败');
      }

      const data = await response.json();
      toast.success(`创建成功: ${data.code}`);
      setShowCreateDialog(false);
      setCreateCode('');
      fetchCodes();
    } catch (error: any) {
      toast.error(error.message || '创建失败');
    }
  };

  // Batch generate
  const handleBatch = async () => {
    const count = parseInt(batchCount);

    if (isNaN(count) || count < 1 || count > 1000) {
      toast.error('数量必须在1-1000之间');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const body: any = { count };

      const response = await fetch(`${API_BASE_URL}/apply/codes/batch`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || '批量生成失败');
      }

      const data = await response.json();
      setBatchCodes(data.codes);
      toast.success(`成功生成 ${data.created} 个申请码`);
      setShowBatchDialog(false);
      setShowBatchResultDialog(true);
      fetchCodes();
    } catch (error: any) {
      toast.error(error.message || '批量生成失败');
    }
  };

  // Delete code
  const handleOpenDelete = (code: ApplyCode) => {
    setDeleteId(code.id);
    setDeleteCode(code.code);
    setShowDeleteDialog(true);
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/apply/codes/${deleteId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || '删除失败');
      }

      toast.success('删除成功');
      setShowDeleteDialog(false);
      fetchCodes();
    } catch (error: any) {
      toast.error(error.message || '删除失败');
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('已复制到剪贴板');
  };

  const copyBatchCodes = () => {
    const text = batchCodes.join('\n');
    navigator.clipboard.writeText(text);
    toast.success('已复制到剪贴板');
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2">
        <Loader2 className="h-5 w-5 animate-spin" />
        <p>加载中...</p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">申请码管理</h1>
            <p className="text-muted-foreground mt-1">共 {total} 个申请码</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setShowBatchDialog(true)}>
              <Plus className="mr-2 h-4 w-4" />
              批量生成
            </Button>
            <Button onClick={() => setShowCreateDialog(true)}>
              <Plus className="mr-2 h-4 w-4" />
              生成申请码
            </Button>
          </div>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex gap-4">
              <div className="flex-1">
                <Label>筛选状态</Label>
                <Select value={filterUsed} onValueChange={setFilterUsed}>
                  <SelectTrigger>
                    <SelectValue placeholder="全部" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部</SelectItem>
                    <SelectItem value="0">未使用</SelectItem>
                    <SelectItem value="1">已使用</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Apply Codes Table */}
        <Card>
          <CardContent className="pt-6">
            {codes.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">暂无申请码数据</p>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>申请码</TableHead>
                      <TableHead>状态</TableHead>
                      <TableHead>使用者ID</TableHead>
                      <TableHead>使用时间</TableHead>
                      <TableHead>创建时间</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {codes.map((code) => (
                      <TableRow key={code.id}>
                        <TableCell>{code.id}</TableCell>
                        <TableCell className="font-mono">
                          <div className="flex items-center gap-2">
                            <span className="break-all">{code.code}</span>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => copyToClipboard(code.code)}
                            >
                              <Copy className="h-3 w-3" />
                            </Button>
                          </div>
                        </TableCell>
                        <TableCell>
                          {code.used ? (
                            <Badge variant="secondary">已使用</Badge>
                          ) : (
                            <Badge variant="default">未使用</Badge>
                          )}
                        </TableCell>
                        <TableCell>{code.used_by || '-'}</TableCell>
                        <TableCell>
                          {code.used_at
                            ? new Date(code.used_at).toLocaleString()
                            : '-'}
                        </TableCell>
                        <TableCell>
                          {new Date(code.created_at).toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleOpenDelete(code)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-4">
                    <Button
                      variant="outline"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                    >
                      上一页
                    </Button>
                    <span className="text-sm text-muted-foreground">
                      第 {page} / {totalPages} 页
                    </span>
                    <Button
                      variant="outline"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                    >
                      下一页
                    </Button>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Create Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>生成申请码</DialogTitle>
            <DialogDescription>生成单个申请码，可自定义或自动生成32位随机码</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="create-code">申请码（留空自动生成）</Label>
              <Input
                id="create-code"
                value={createCode}
                onChange={(e) => setCreateCode(e.target.value)}
                placeholder="留空自动生成32位随机码"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
              取消
            </Button>
            <Button onClick={handleCreate}>生成</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Batch Generate Dialog */}
      <Dialog open={showBatchDialog} onOpenChange={setShowBatchDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>批量生成申请码</DialogTitle>
            <DialogDescription>批量生成多个申请码</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="batch-count">生成数量 (1-1000) *</Label>
              <Input
                id="batch-count"
                type="number"
                min="1"
                max="1000"
                value={batchCount}
                onChange={(e) => setBatchCount(e.target.value)}
                placeholder="生成数量"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowBatchDialog(false)}>
              取消
            </Button>
            <Button onClick={handleBatch}>生成</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Batch Result Dialog */}
      <Dialog open={showBatchResultDialog} onOpenChange={setShowBatchResultDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>批量生成结果</DialogTitle>
            <DialogDescription>
              成功生成 {batchCodes.length} 个申请码
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="max-h-96 overflow-y-auto border rounded p-4">
              <div className="space-y-1 font-mono text-sm break-all">
                {batchCodes.map((code, index) => (
                  <div key={index}>{code}</div>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={copyBatchCodes} className="flex-1">
                <Copy className="mr-2 h-4 w-4" />
                复制全部
              </Button>
            </div>
          </div>

          <DialogFooter>
            <Button onClick={() => setShowBatchResultDialog(false)}>关闭</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除申请码 "{deleteCode}" 吗？此操作无法撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default AdminApplyCodePage;
