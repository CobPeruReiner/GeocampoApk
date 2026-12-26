import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import type { AdvisorRoutePlan } from '@/services/api';
import { api } from '@/services/api';
import { FieldMap } from '@/features/field/map';
import { AppHeader, BackHeader, Icon, Page, Pill } from '@/features/field/ui';
import { useFieldSession } from '@/features/field/session';
import { palette, radius } from '@/theme/tokens';

export default function SupervisorRouteScreen() {
  const { advisorId } = useLocalSearchParams<{ advisorId: string }>();
  const { token, selectedPortfolio } = useFieldSession();
  const [plan, setPlan] = useState<AdvisorRoutePlan>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    const id = Number(advisorId);
    if (!token || !selectedPortfolio || !Number.isInteger(id) || id <= 0) return;
    setLoading(true); setError('');
    try { setPlan(await api.advisorRoute(token, selectedPortfolio.id_table, id)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'No fue posible consultar la ruta del gestor.'); }
    finally { setLoading(false); }
  }, [advisorId, selectedPortfolio, token]);
  useEffect(() => { void load(); }, [load]);
  const stops = useMemo(() => (plan?.items || []).filter((item) => item.selected).sort((a, b) => Number(a.visit_order || 99999) - Number(b.visit_order || 99999)), [plan]);
  const mapPoints = useMemo(() => stops.filter((item) => Number.isFinite(Number(item.latitude)) && Number.isFinite(Number(item.longitude))).map((item, index) => ({ id: item.assignment_id, name: `${index + 1}. ${item.name || 'Cuenta sin nombre'}`, detail: item.suggested_address || item.account || item.identifier, latitude: Number(item.latitude), longitude: Number(item.longitude) })), [stops]);

  return <Page><AppHeader/><BackHeader title="Ruta del gestor"/><ScrollView contentContainerStyle={styles.scroll} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={palette.red}/> }>
    {loading && !plan ? <View style={styles.loading}><ActivityIndicator color={palette.red}/><Text style={styles.loadingText}>Consultando ruta…</Text></View> : null}
    {error ? <View style={styles.notice}><Icon name="warning-outline" color={palette.amber}/><Text style={styles.noticeText}>{error}</Text></View> : null}
    {plan ? <><View style={styles.heading}><Text style={styles.title}>{plan.advisor.name}</Text><Text style={styles.subtitle}>Ruta semanal {plan.week.startDate} al {plan.week.endDate}</Text></View>
      {plan.route && stops.length ? <><View style={styles.active}><Icon name="git-network-outline" color="#fff" size={25}/><View style={{ flex: 1 }}><Text style={styles.activeTitle}>Ruta semanal activa</Text><Text style={styles.activeText}>{stops.length} parada{stops.length === 1 ? '' : 's'} configurada{stops.length === 1 ? '' : 's'} por el gestor</Text></View></View>
        <View style={styles.mapSection}><Text style={styles.section}>Mapa de ruta</Text><Text style={styles.help}>{mapPoints.length} de {stops.length} paradas tienen coordenadas válidas. La línea indica el orden definido por el gestor.</Text><FieldMap location={null} points={mapPoints} drawRoute title={`${mapPoints.length} parada${mapPoints.length === 1 ? '' : 's'} ubicada${mapPoints.length === 1 ? '' : 's'}`}/></View>
        <View style={styles.list}><Text style={styles.section}>Paradas programadas</Text>{stops.map((item, index) => <View key={item.assignment_id} style={styles.stop}><View style={styles.number}><Text style={styles.numberText}>{index + 1}</Text></View><View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={2} style={styles.name}>{item.name || 'Cuenta sin nombre'}</Text><Text numberOfLines={1} style={styles.detail}>{item.account || item.identifier}</Text><Text numberOfLines={2} style={styles.address}>{item.suggested_address || 'Sin dirección validada'}</Text></View>{item.locked ? <Pill label="Gestionada" tone="green"/> : null}</View>)}</View>
      </> : <View style={styles.empty}><Icon name="map-outline" size={34} color={palette.green}/><Text style={styles.emptyTitle}>El gestor no tiene una ruta activa</Text><Text style={styles.emptyText}>Las cuentas asignadas aparecerán aquí cuando el gestor organice y guarde sus paradas semanales.</Text></View>}</> : null}
  </ScrollView></Page>;
}

const styles = StyleSheet.create({
  scroll: { padding: 20, gap: 16, paddingBottom: 32 }, loading: { minHeight: 180, alignItems: 'center', justifyContent: 'center', gap: 10 }, loadingText: { color: palette.muted }, notice: { backgroundColor: palette.amberSoft, borderRadius: 14, padding: 14, flexDirection: 'row', gap: 8, alignItems: 'center' }, noticeText: { flex: 1, color: palette.amber, fontWeight: '700' }, heading: { gap: 4 }, title: { color: palette.ink, fontSize: 27, fontWeight: '900' }, subtitle: { color: palette.muted, fontSize: 14 }, active: { backgroundColor: palette.black, borderRadius: radius.lg, padding: 17, gap: 12, flexDirection: 'row', alignItems: 'center' }, activeTitle: { color: '#fff', fontSize: 18, fontWeight: '900' }, activeText: { color: '#D2CCC5', marginTop: 3, fontSize: 13 }, section: { color: palette.ink, fontSize: 20, fontWeight: '900' }, mapSection: { gap: 8 }, help: { color: palette.muted, fontSize: 13, lineHeight: 19 }, list: { gap: 8 }, stop: { borderWidth: 1, borderColor: palette.line, backgroundColor: palette.surface, borderRadius: 14, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }, number: { width: 29, height: 29, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.red }, numberText: { color: '#fff', fontSize: 13, fontWeight: '900' }, name: { color: palette.ink, fontSize: 16, fontWeight: '900' }, detail: { color: palette.muted, fontSize: 13, marginTop: 3 }, address: { color: palette.muted, fontSize: 12, lineHeight: 17, marginTop: 3 }, empty: { borderWidth: 1.5, borderColor: palette.line, borderRadius: radius.lg, padding: 28, gap: 8, alignItems: 'center' }, emptyTitle: { color: palette.ink, fontSize: 18, fontWeight: '900', textAlign: 'center' }, emptyText: { color: palette.muted, lineHeight: 20, textAlign: 'center' },
});
