// deliveryResult says how a test notification went, and what to do if it
// didn't arrive.
export function deliveryResult({ enabled, installs, accepted }) {
  if (!enabled) {
    return { error: 'Push is off. Set FIREBASE_SERVICE_ACCOUNT on the backend, then try again.' }
  }
  if (installs === 0) {
    return {
      error: 'No phone to send to. They need to sign in to the app and allow notifications first.',
    }
  }
  if (accepted === 0) {
    return { error: 'Firebase didn’t accept it. The backend’s logs say why.' }
  }
  const phones = installs === 1 ? '1 phone' : `${installs} phones`
  return {
    sent: accepted === installs ? `Sent to ${phones}.` : `Sent to ${accepted} of ${phones}.`,
  }
}
