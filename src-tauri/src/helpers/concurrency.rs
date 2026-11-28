use std::sync::{Mutex, MutexGuard};

/// Bloquea un `Mutex` recuperando el guardián incluso si el lock está envenenado.
///
/// Un `Mutex` solo se envenena si un hilo entró en pánico mientras lo sostenía.
/// En ese caso los datos siguen siendo accesibles; se prefiere continuar con la
/// ejecución antes que abortar la aplicación por un estado que, de hecho, no
/// tiene por qué estar corrupto.
pub fn lock<T>(mutex: &Mutex<T>) -> MutexGuard<'_, T> {
    mutex
        .lock()
        .unwrap_or_else(|poisoned| poisoned.into_inner())
}
