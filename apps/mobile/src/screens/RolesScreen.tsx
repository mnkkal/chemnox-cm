import { useState } from 'react';
import { Alert, FlatList, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Feather } from '@expo/vector-icons';
import { api } from '../api/client';
import { AppButton, Badge, Card, Field, LoadingBlock, Row, Screen } from '../components/ui';
import { colors, spacing } from '../theme/theme';
import type { Role } from '../types';

export function RolesScreen() {
  const queryClient = useQueryClient();

  const [modalVisible, setModalVisible] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [permissionType, setPermissionType] = useState<'all' | 'custom'>('custom');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);

  const { data: rolesData, isLoading: rolesLoading } = useQuery({
    queryKey: ['roles'],
    queryFn: () => api.roles(),
  });

  const { data: permissionsData } = useQuery({
    queryKey: ['rolePermissions'],
    queryFn: () => api.rolePermissions(),
  });

  const createMutation = useMutation({
    mutationFn: api.createRole,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      closeForm();
      Alert.alert('Success', 'Role created successfully');
    },
    onError: (err: any) => Alert.alert('Error', err.message || 'Failed to create role'),
  });

  const updateMutation = useMutation({
    mutationFn: (data: { id: number; body: any }) => api.updateRole(data.id, data.body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      closeForm();
      Alert.alert('Success', 'Role updated successfully');
    },
    onError: (err: any) => Alert.alert('Error', err.message || 'Failed to update role'),
  });

  const deleteMutation = useMutation({
    mutationFn: api.deleteRole,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      Alert.alert('Success', 'Role deleted successfully');
    },
    onError: (err: any) => Alert.alert('Error', err.message || 'Failed to delete role'),
  });

  const openForm = (role?: Role) => {
    if (role) {
      setEditingRole(role);
      setName(role.name);
      setDescription(role.description || '');
      setPermissionType(role.permission_type);
      setSelectedPermissions(role.permissions || []);
    } else {
      setEditingRole(null);
      setName('');
      setDescription('');
      setPermissionType('custom');
      setSelectedPermissions(['attendance', 'visits', 'tasks', 'orders', 'products']);
    }
    setModalVisible(true);
  };

  const closeForm = () => {
    setModalVisible(false);
    setEditingRole(null);
  };

  const togglePermission = (key: string) => {
    setSelectedPermissions((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Role name is required');
      return;
    }

    const payload = {
      name: name.trim(),
      description: description.trim() || undefined,
      permission_type: permissionType,
      permissions: permissionType === 'all' ? [] : selectedPermissions,
    };

    if (editingRole) {
      updateMutation.mutate({ id: editingRole.id, body: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleDelete = (role: Role) => {
    Alert.alert('Delete Role', `Are you sure you want to delete role "${role.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(role.id) },
    ]);
  };

  return (
    <Screen edges={['left', 'right']} title="Role Management" subtitle="Configure field force access levels and permissions.">
      <Row style={{ justifyContent: 'flex-end' }}>
        <AppButton label="+ Create Role" onPress={() => openForm()} variant="primary" />
      </Row>

      {rolesLoading ? (
        <LoadingBlock label="Loading roles..." />
      ) : (
        <FlatList
          scrollEnabled={false}
          data={rolesData?.roles || []}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ gap: spacing.md, paddingBottom: spacing.xl }}
          renderItem={({ item }) => (
            <Card>
              <Row style={{ justifyContent: 'space-between' }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ color: colors.ink, fontWeight: '800', fontSize: 16 }}>{item.name}</Text>
                  {item.description ? <Text style={{ color: colors.muted, fontSize: 13 }}>{item.description}</Text> : null}
                </View>
                <Badge
                  label={item.permission_type === 'all' ? 'All Access' : 'Custom'}
                  tone={item.permission_type === 'all' ? 'warning' : 'neutral'}
                />
              </Row>

              <Row style={{ marginTop: 6 }}>
                <Badge label={`${item.users_count || 0} User(s) Assigned`} tone="neutral" />
                {item.permission_type === 'custom' ? (
                  <Badge label={`${item.permissions?.length || 0} Permissions`} tone="success" />
                ) : null}
              </Row>

              <Row style={{ justifyContent: 'flex-end', marginTop: spacing.sm }}>
                <AppButton label="Edit" onPress={() => openForm(item)} variant="secondary" />
                <AppButton label="Delete" onPress={() => handleDelete(item)} variant="danger" />
              </Row>
            </Card>
          )}
        />
      )}

      {/* Role Form Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={closeForm}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: colors.surface, borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: spacing.lg, gap: spacing.md, maxHeight: '90%' }}>
            <Text style={{ color: colors.ink, fontSize: 20, fontWeight: '800' }}>
              {editingRole ? 'Edit Role' : 'Create Role'}
            </Text>

            <Field label="Role Name" placeholder="e.g. Area Sales Executive" value={name} onChangeText={setName} />
            <Field label="Description" placeholder="Role responsibilities..." value={description} onChangeText={setDescription} />

            <Text style={{ color: colors.ink, fontWeight: '700', fontSize: 13 }}>Permission Type</Text>
            <Row>
              <View style={{ flex: 1 }}>
                <AppButton
                  label="Custom Permissions"
                  onPress={() => setPermissionType('custom')}
                  variant={permissionType === 'custom' ? 'primary' : 'ghost'}
                />
              </View>
              <View style={{ flex: 1 }}>
                <AppButton
                  label="All Administrator Access"
                  onPress={() => setPermissionType('all')}
                  variant={permissionType === 'all' ? 'primary' : 'ghost'}
                />
              </View>
            </Row>

            {permissionType === 'custom' ? (
              <View style={{ gap: spacing.sm, marginTop: 4 }}>
                <Text style={{ color: colors.ink, fontWeight: '700', fontSize: 13 }}>Assign Field Force Permissions</Text>
                <ScrollView style={{ maxHeight: 240 }} keyboardShouldPersistTaps="handled">
                  {(permissionsData?.permissions || []).map((group) => (
                    <View key={group.key} style={{ marginBottom: spacing.sm }}>
                      <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 13, marginBottom: 4 }}>{group.name}</Text>
                      {group.children.map((child) => {
                        const isChecked = selectedPermissions.includes(child.key);
                        return (
                          <Pressable
                            key={child.key}
                            onPress={() => togglePermission(child.key)}
                            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}
                          >
                            <Feather
                              name={isChecked ? 'check-square' : 'square'}
                              size={18}
                              color={isChecked ? colors.primary : colors.muted}
                            />
                            <Text style={{ color: colors.ink, fontSize: 14 }}>{child.name}</Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  ))}
                </ScrollView>
              </View>
            ) : null}

            <Row style={{ marginTop: spacing.md }}>
              <View style={{ flex: 1 }}>
                <AppButton label="Cancel" onPress={closeForm} variant="ghost" />
              </View>
              <View style={{ flex: 1 }}>
                <AppButton
                  label={editingRole ? 'Update Role' : 'Create Role'}
                  onPress={handleSave}
                  variant="primary"
                  loading={createMutation.isPending || updateMutation.isPending}
                />
              </View>
            </Row>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}
