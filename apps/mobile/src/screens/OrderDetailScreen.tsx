import { Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { apiDay } from '../utils/dates';
import { api } from '../api/client';
import { AppButton, Badge, Card, LoadingBlock, Row, Screen } from '../components/ui';
import { colors, spacing } from '../theme/theme';

type ParamList = {
  OrderDetail: { orderId: number };
};

export function OrderDetailScreen() {
  const route = useRoute<RouteProp<ParamList, 'OrderDetail'>>();
  const navigation = useNavigation<any>();
  const { orderId } = route.params;
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => api.orderDetail(orderId),
  });

  if (isLoading) return <Screen edges={['left', 'right']} title="Order"><LoadingBlock label="Loading order..." /></Screen>;
  if (error || !data?.order) return <Screen edges={['left', 'right']} title="Order"><Card><Text style={{ color: colors.danger }}>Order not found</Text><AppButton label="Go back" onPress={() => navigation.goBack()} variant="ghost" /></Card></Screen>;

  const order = data.order;
  const isPending = order.status === 'pending_approval';

  return (
    <Screen edges={['left', 'right']} title={`Order #${order.increment_id ?? order.id}`} subtitle={`Created ${apiDay(order.created_at)}`}>
      <Card>
        <Row>
          <Badge label={order.status_label ?? order.status} tone={isPending ? 'warning' : order.status === 'approved' ? 'success' : 'neutral'} />
          <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 18 }}>₹{Number(order.grand_total).toFixed(2)}</Text>
        </Row>
      </Card>

      <Card>
        <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 16, marginBottom: 6 }}>Customer</Text>
        <Text style={{ color: colors.ink }}>{order.customer_first_name ?? 'N/A'}</Text>
        <Text style={{ color: colors.muted }}>{order.customer_email}</Text>
        {order.customer_mobile ? <Text style={{ color: colors.muted }}>📞 {order.customer_mobile}</Text> : null}
        <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>Shop ID: {order.shop_id ?? 'N/A'}</Text>
      </Card>

      <Card>
        <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 16, marginBottom: 6 }}>Amount</Text>
        <Row>
          <Text style={{ color: colors.muted }}>Subtotal</Text>
          <Text style={{ color: colors.ink, fontWeight: '800' }}>₹{Number(order.sub_total ?? order.grand_total).toFixed(2)}</Text>
        </Row>
        {order.tax_amount ? <Row><Text style={{ color: colors.muted }}>Tax</Text><Text style={{ color: colors.ink, fontWeight: '800' }}>₹{Number(order.tax_amount).toFixed(2)}</Text></Row> : null}
        {order.shipping_amount ? <Row><Text style={{ color: colors.muted }}>Shipping</Text><Text style={{ color: colors.ink, fontWeight: '800' }}>₹{Number(order.shipping_amount).toFixed(2)}</Text></Row> : null}
        {order.discount_amount ? <Row><Text style={{ color: colors.muted }}>Discount</Text><Text style={{ color: colors.ink, fontWeight: '800' }}>-₹{Number(order.discount_amount).toFixed(2)}</Text></Row> : null}
        <View style={{ borderTopWidth: 1, borderTopColor: colors.line, marginTop: spacing.sm, paddingTop: spacing.sm }}>
          <Row>
            <Text style={{ color: colors.ink, fontSize: 16, fontWeight: '900' }}>Grand total</Text>
            <Text style={{ color: colors.ink, fontSize: 18, fontWeight: '900' }}>₹{Number(order.grand_total).toFixed(2)}</Text>
          </Row>
        </View>
      </Card>

      {order.items?.length > 0 ? (
        <Card>
          <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 16, marginBottom: 6 }}>Items ({order.items_count ?? order.items.length})</Text>
          {order.items.map((item: any, i: number) => (
            <View key={i} style={{ paddingVertical: 4, borderBottomWidth: i < order.items.length - 1 ? 1 : 0, borderBottomColor: colors.line }}>
              <Text style={{ color: colors.ink, fontWeight: '700' }}>{item.name}</Text>
              <Row>
                <Text style={{ color: colors.muted, fontSize: 12 }}>SKU: {item.sku} × {item.qty} @ ₹{Number(item.price).toFixed(2)}</Text>
                <Text style={{ color: colors.ink, fontWeight: '800' }}>₹{Number(item.total).toFixed(2)}</Text>
              </Row>
            </View>
          ))}
        </Card>
      ) : null}

      {isPending ? (
        <AppButton label="Edit order" onPress={() => navigation.navigate('Main', { screen: 'Orders', params: { editOrderId: order.id } })} variant="secondary" />
      ) : null}
      <AppButton label="Refresh" onPress={() => refetch()} variant="ghost" />
      <AppButton label="Back" onPress={() => navigation.goBack()} variant="ghost" />
    </Screen>
  );
}
