import { useState, useMemo } from 'react';
import { Alert, FlatList, Modal, Text, View } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { useAuthStore } from '../store/authStore';
import { AppButton, Badge, Card, Field, LoadingBlock, Row, Screen } from '../components/ui';
import { PickerModal } from '../components/PickerModal';
import { colors, spacing } from '../theme/theme';
import type { AdminUser } from '../types';

export function UsersScreen() {
  const currentUser = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [territory, setTerritory] = useState('');
  const [roleId, setRoleId] = useState<number | null>(null);
  const [roleName, setRoleName] = useState('');
  const [managerId, setManagerId] = useState<number | null>(null);
  const [managerName, setManagerName] = useState('');
  const [status, setStatus] = useState(true);

  const [rolePickerVisible, setRolePickerVisible] = useState(false);
  const [managerPickerVisible, setManagerPickerVisible] = useState(false);

  const isAdmin = useMemo(() => {
    if (!currentUser?.permissions) return false;
    return (
      currentUser.permissions.includes('all') ||
      currentUser.permissions.includes('settings.users') ||
      currentUser.permissions.includes('settings.users.create') ||
      currentUser.permissions.includes('settings.users.edit')
    );
  }, [currentUser]);

  const { data: usersData, isLoading: usersLoading, refetch } = useQuery({
    queryKey: ['users', search],
    queryFn: () => api.users(search),
  });

  const { data: rolesData } = useQuery({
    queryKey: ['roles'],
    queryFn: () => api.roles(),
    enabled: isAdmin,
  });

  const createMutation = useMutation({
    mutationFn: api.createUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      closeForm();
      Alert.alert('Success', 'User created successfully');
    },
    onError: (err: any) => Alert.alert('Error', err.message || 'Failed to create user'),
  });

  const updateMutation = useMutation({
    mutationFn: (data: { id: number; body: any }) => api.updateUser(data.id, data.body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      closeForm();
      Alert.alert('Success', 'User updated successfully');
    },
    onError: (err: any) => Alert.alert('Error', err.message || 'Failed to update user'),
  });

  const deleteMutation = useMutation({
    mutationFn: api.deleteUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      Alert.alert('Success', 'User deleted successfully');
    },
    onError: (err: any) => Alert.alert('Error', err.message || 'Failed to delete user'),
  });

  const openForm = (user?: AdminUser) => {
    if (user) {
      setEditingUser(user);
      setName(user.name);
      setEmail(user.email);
      setPassword('');
      setTerritory(user.territory || '');
      setRoleId(user.role_id);
      setRoleName(user.role_name || '');
      setManagerId(user.manager_id || null);
      setManagerName(user.manager_name || '');
      setStatus(user.status);
    } else {
      setEditingUser(null);
      setName('');
      setEmail('');
      setPassword('');
      setTerritory('');
      setRoleId(rolesData?.roles[0]?.id || null);
      setRoleName(rolesData?.roles[0]?.name || '');
      setManagerId(null);
      setManagerName('');
      setStatus(true);
    }
    setModalVisible(true);
  };

  const closeForm = () => {
    setModalVisible(false);
    setEditingUser(null);
  };

  const handleSave = () => {
    if (!name.trim() || !email.trim()) {
      Alert.alert('Error', 'Name and Email are required');
      return;
    }

    if (!editingUser && !password.trim()) {
      Alert.alert('Error', 'Password is required for new users');
      return;
    }

    if (!roleId) {
      Alert.alert('Error', 'Please select a role');
      return;
    }

    const payload = {
      name: name.trim(),
      email: email.trim(),
      password: password.trim() ? password.trim() : undefined,
      role_id: roleId,
      territory: territory.trim() || undefined,
      manager_id: managerId || undefined,
      status,
    };

    if (editingUser) {
      updateMutation.mutate({ id: editingUser.id, body: payload });
    } else {
      createMutation.mutate(payload as any);
    }
  };

  const handleDelete = (user: AdminUser) => {
    Alert.alert('Delete User', `Are you sure you want to delete ${user.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(user.id) },
    ]);
  };

  const roleItems = useMemo(() => {
    return (rolesData?.roles || []).map((r) => ({ id: r.id, label: r.name, sublabel: r.description || '' }));
  }, [rolesData]);

  const managerItems = useMemo(() => {
    return (usersData?.users || [])
      .filter((u) => u.id !== editingUser?.id)
      .map((u) => ({ id: u.id, label: u.name, sublabel: `${u.role_name || ''} - ${u.email}` }));
  }, [usersData, editingUser]);

  return (
    <Screen edges={['left', 'right']} title="Team Directory" subtitle={isAdmin ? 'Manage users, roles, and field assignments.' : 'View field force team members.'}>
      <Row>
        <View style={{ flex: 1 }}>
          <Field label="Search Team" placeholder="Search by name, email or territory..." value={search} onChangeText={setSearch} />
        </View>
        {isAdmin ? <AppButton label="+ Add User" onPress={() => openForm()} variant="primary" /> : null}
      </Row>

      {usersLoading ? (
        <LoadingBlock label="Loading team..." />
      ) : (
        <FlatList
          scrollEnabled={false}
          data={usersData?.users || []}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ gap: spacing.md, paddingBottom: spacing.xl }}
          renderItem={({ item }) => (
            <Card>
              <Row style={{ justifyContent: 'space-between' }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ color: colors.ink, fontWeight: '800', fontSize: 16 }}>{item.name}</Text>
                  <Text style={{ color: colors.muted, fontSize: 13 }}>{item.email}</Text>
                </View>
                <Badge label={item.status ? 'Active' : 'Inactive'} tone={item.status ? 'success' : 'danger'} />
              </Row>

              <Row style={{ marginTop: 4, flexWrap: 'wrap' }}>
                <Badge label={`Role: ${item.role_name || 'N/A'}`} tone="neutral" />
                {item.territory ? <Badge label={`Territory: ${item.territory}`} tone="warning" /> : null}
                {item.manager_name ? <Badge label={`Manager: ${item.manager_name}`} tone="neutral" /> : null}
              </Row>

              {isAdmin ? (
                <Row style={{ justifyContent: 'flex-end', marginTop: spacing.sm }}>
                  <AppButton label="Edit" onPress={() => openForm(item)} variant="secondary" />
                  {currentUser?.id !== item.id ? (
                    <AppButton label="Delete" onPress={() => handleDelete(item)} variant="danger" />
                  ) : null}
                </Row>
              ) : null}
            </Card>
          )}
        />
      )}

      {/* Create / Edit Form Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={closeForm}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: colors.surface, borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: spacing.lg, gap: spacing.md, maxHeight: '90%' }}>
            <Text style={{ color: colors.ink, fontSize: 20, fontWeight: '800' }}>
              {editingUser ? 'Edit User' : 'Create New User'}
            </Text>

            <Field label="Full Name" placeholder="e.g. Rahul Sharma" value={name} onChangeText={setName} />
            <Field label="Email Address" placeholder="e.g. rahul@chemnox.in" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
            <Field label={editingUser ? 'New Password (leave blank to keep current)' : 'Password'} placeholder="Min 6 characters" value={password} onChangeText={setPassword} secureTextEntry />
            <Field label="Role" placeholder="Select Role" value={roleName} editable={false} onPress={() => setRolePickerVisible(true)} />
            <Field label="Territory / Region" placeholder="e.g. North Zone - Sector 4" value={territory} onChangeText={setTerritory} />
            <Field label="Reporting Manager" placeholder="Select Manager (Optional)" value={managerName || 'None'} editable={false} onPress={() => setManagerPickerVisible(true)} />

            <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: colors.ink, fontWeight: '700' }}>Account Status</Text>
              <AppButton label={status ? 'Active' : 'Inactive'} onPress={() => setStatus(!status)} variant={status ? 'secondary' : 'danger'} />
            </Row>

            <Row style={{ marginTop: spacing.md }}>
              <View style={{ flex: 1 }}>
                <AppButton label="Cancel" onPress={closeForm} variant="ghost" />
              </View>
              <View style={{ flex: 1 }}>
                <AppButton
                  label={editingUser ? 'Update User' : 'Create User'}
                  onPress={handleSave}
                  variant="primary"
                  loading={createMutation.isPending || updateMutation.isPending}
                />
              </View>
            </Row>
          </View>
        </View>
      </Modal>

      {/* Role Picker */}
      <PickerModal
        visible={rolePickerVisible}
        title="Select Role"
        items={roleItems}
        onSelect={(item) => {
          setRoleId(Number(item.id));
          setRoleName(item.label);
          setRolePickerVisible(false);
        }}
        onClose={() => setRolePickerVisible(false)}
      />

      {/* Manager Picker */}
      <PickerModal
        visible={managerPickerVisible}
        title="Select Reporting Manager"
        items={[{ id: 0, label: 'None (No Manager)' }, ...managerItems]}
        onSelect={(item) => {
          if (item.id === 0) {
            setManagerId(null);
            setManagerName('');
          } else {
            setManagerId(Number(item.id));
            setManagerName(item.label);
          }
          setManagerPickerVisible(false);
        }}
        onClose={() => setManagerPickerVisible(false)}
      />
    </Screen>
  );
}
