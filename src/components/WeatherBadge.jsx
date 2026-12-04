import Badge from './Badge'
import {getCourtStatus} from '../utils/courtStatus'

export default function WeatherBadge({court, weather}) {
    const status = getCourtStatus(weather, court)
    return <Badge tone={status.tone}>{status.label}</Badge>
}