import { useEffect, useState } from 'react'
import { api } from '../../api/client'
import type { Device, Claim } from '../../api/schema'
import { Button } from '../../components/ui/Button'
import { Screen, Panel, Field, Feedback, RemoteState } from './shared'
import { inputClass, useRemote, useAction, date, words } from './state'
import { useLang } from '../../i18n'

export function DevicesPage() {
  const remote = useRemote<Device[]>('/v1/devices', true)
  const action = useAction()
  const [deviceId, setDeviceId] = useState('')
  const [claim, setClaim] = useState<Claim | null>(null)
  const [pollError, setPollError] = useState('')
  const { reload } = remote
  const { t } = useLang()
  useEffect(() => {
    if (!claim || claim.status !== 'pending') return
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      api<Claim>(`/v1/device-claims/${claim.id}`, { signal: controller.signal })
        .then((next) => {
          if (!controller.signal.aborted) {
            setPollError('')
            setClaim(next)
            if (next.status === 'confirmed') reload()
          }
        })
        .catch((e) => {
          if (!controller.signal.aborted) setPollError(e.message)
        })
    }, 3000)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [claim, reload])
  return (
    <Screen
      title="Lumify Companion"
      description={t(
        'The huggable AIoT companion. Optional: the app works fully on its own. Status comes from the device’s latest report.',
        'Teman AIoT yang bisa dipeluk. Opsional: aplikasi berfungsi penuh tanpa perangkat ini. Status diambil dari laporan terakhir perangkat.',
      )}
    >
      <RemoteState remote={remote} empty={!remote.value?.length} />
      {remote.value?.map((d) => (
        <DeviceCard
          key={`${d.id}:${d.version}`}
          device={d}
          reload={remote.reload}
        />
      ))}
      <Panel>
        <h2 className="text-[17px] font-semibold text-brown-dark">{t('Pair a device', 'Hubungkan perangkat')}</h2>
        <p className="text-sm text-ink-secondary">
          {t(
            'Enter the registered device ID from its QR label, then finish secure provisioning on the device itself. Never enter Wi-Fi passwords or factory keys on this page.',
            'Masukkan ID perangkat dari label QR, lalu selesaikan provisioning aman di perangkatnya. Jangan pernah memasukkan kata sandi Wi-Fi atau kunci pabrik di halaman ini.',
          )}
        </p>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            void action.run(
              async () =>
                setClaim(
                  await api<Claim>('/v1/device-claims', {
                    method: 'POST',
                    body: { device_id: deviceId },
                  }),
                ),
              t('Claim created. The device must confirm it.', 'Klaim dibuat. Perangkat harus mengonfirmasinya.'),
            )
          }}
        >
          <Field label={t('Device ID', 'ID perangkat')}>
            <input
              className={inputClass}
              required
              value={deviceId}
              onChange={(e) => setDeviceId(e.target.value)}
            />
          </Field>
          <Button type="submit" loading={action.busy}>
            {t('Start pairing', 'Mulai menghubungkan')}
          </Button>
        </form>
        <Feedback {...action} />
        <Feedback error={pollError} />
        {claim && (
          <div className="space-y-2">
            <p className="text-sm text-brown-dark">
              {t('Pairing', 'Status')}: {words(claim.status)} · {t('expires', 'berakhir')} {date(claim.expires_at)}
            </p>
            {claim.status === 'pending' && (
              <>
                <p className="text-sm text-ink-secondary">
                  {t('Pass these values to the device’s secure lumify-claim provisioning step.', 'Berikan nilai ini ke langkah provisioning lumify-claim di perangkat.')}
                </p>
                <Field label={t('Claim ID', 'ID klaim')}>
                  <input className={inputClass} readOnly value={claim.id} />
                </Field>
                <Field label={t('Challenge', 'Tantangan')}>
                  <textarea
                    className={inputClass}
                    readOnly
                    value={claim.challenge ?? ''}
                  />
                </Field>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() =>
                    void action.run(
                      async () =>
                        setClaim(
                          await api<Claim>(`/v1/device-claims/${claim.id}`),
                        ),
                      '',
                    )
                  }
                >
                  {t('Check pairing', 'Cek status')}
                </Button>
              </>
            )}
          </div>
        )}
      </Panel>
    </Screen>
  )
}
function DeviceCard({
  device,
  reload,
}: {
  device: Device
  reload: () => void
}) {
  const action = useAction()
  const { t } = useLang()
  const [name, setName] = useState(device.name)
  const none = t('Not reported', 'Belum dilaporkan')
  return (
    <Panel>
      <h2 className="text-[17px] font-semibold text-brown-dark">{device.name}</h2>
      <dl className="grid gap-1 text-sm text-ink-secondary sm:grid-cols-3">
        <div>
          <dt className="text-xs text-ink-muted">{t('Status', 'Status')}</dt>
          <dd>{words(device.status)}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-muted">{t('Battery', 'Baterai')}</dt>
          <dd>{device.battery_percent === null ? none : `${device.battery_percent}%`}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-muted">{t('Last seen', 'Terakhir aktif')}</dt>
          <dd>{device.last_seen_at ? date(device.last_seen_at) : none}</dd>
        </div>
      </dl>
      <p className="text-xs text-ink-muted">Firmware: {device.firmware_version || none}</p>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          void action.run(async () => {
            await api(`/v1/devices/${device.id}`, {
              method: 'PATCH',
              body: { name, version: device.version },
            })
            reload()
          })
        }}
      >
        <Field label={t('Device name', 'Nama perangkat')}>
          <input
            className={inputClass}
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Button type="submit" loading={action.busy}>
          {t('Rename', 'Ganti nama')}
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={action.busy}
          onClick={() => {
            if (window.confirm(t('Unpair this device and revoke its credential?', 'Putuskan perangkat ini dan cabut kredensialnya?')))
              void action.run(async () => {
                await api(`/v1/devices/${device.id}`, { method: 'DELETE' })
                reload()
              }, t('Device unpaired.', 'Perangkat diputuskan.'))
          }}
        >
          {t('Unpair', 'Putuskan')}
        </Button>
        <Feedback {...action} />
      </form>
    </Panel>
  )
}
