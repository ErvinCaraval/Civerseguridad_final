# Reporte Técnico: Implementación de Autenticación y Logging Estructurado

## 1. Aproximaciones de Logging Estructurado en Node.js
Dentro de la pila tecnológica empleada por el proyecto `CalculadorDeRiegoOptimo` (Node.js), el logging estructurado se implementa típicamente a través de bibliotecas especializadas que reemplazan las salidas estándar de consola (`console.log`, `console.error`) por un formato basado en datos estructurados, habitualmente **JSON**. 

Las dos bibliotecas más idiomáticas y maduras en el ecosistema de Node.js son:
- **Winston**: Es la biblioteca de logging más versátil y adoptada universalmente. Permite definir múltiples "transportes" (por ejemplo, escribir a la consola, a un archivo, o enviar los logs a un servicio externo simultáneamente) y soporta un formateo muy granular.
- **Pino**: Conocida por su altísimo rendimiento y baja sobrecarga (overhead). Es ideal para aplicaciones donde la velocidad de escritura de logs es hipercrítica. 

Para este proyecto, se seleccionó **Winston** dada su facilidad para configurar múltiples destinos (consola y archivo de auditoría local) de manera declarativa.

---

## 2. Escenarios Beneficiados para Soportar Tácticas de Seguridad
Se identificaron dos (2) escenarios específicos donde el logging estructurado fortalece la seguridad del sistema, aprovechando el nuevo **Módulo de Autenticación (PostgreSQL + JWT)**:

### Escenario A: Intentos de Inicio de Sesión Fallidos (Prevención de Fuerza Bruta)
- **Contexto**: El endpoint `/api/auth/login` recibe credenciales (email y contraseña). Un actor malicioso puede intentar adivinar contraseñas de forma iterativa contra uno o múltiples correos electrónicos.
- **Táctica de Seguridad Soportada**: *Detección de ataques y Prevención de Fuerza Bruta*.
- **Justificación**: Al estructurar los logs de login fallido, capturamos sistemáticamente la `ip` del cliente, el `email_intentado`, un `traceId` y el evento de seguridad (`ataque_fuerza_bruta_potencial`). Un sistema de monitoreo automatizado (SIEM) como Datadog o Splunk puede leer estos JSON fácilmente y agrupar peticiones por IP o Email, bloqueando el origen si detecta X intentos fallidos en un minuto.

### Escenario B: Accesos no Autorizados a Recursos Protegidos
- **Contexto**: El algoritmo de optimización alojado en `/resolver` ahora está protegido y requiere un token JWT válido. Un usuario podría intentar acceder enviando tokens expirados, falsificados o sin token.
- **Táctica de Seguridad Soportada**: *Trazabilidad, Auditoría de Acceso y Zero-Trust*.
- **Justificación**: Registrar intentos de bypass en formato estructurado bajo el evento `acceso_no_autorizado` permite a los equipos de seguridad cuantificar ataques de reconocimiento o intentos de escalada de privilegios. Al incluir el `endpoint` y el `errorMsg` del JWT (ej. "Token expirado"), se puede identificar rápidamente si la infraestructura está sufriendo intentos de robo de sesiones.

---

## 3. Evidencia del Estado Anterior (Sin Logging Estructurado)
Antes del refactoring, el archivo principal utilizaba la consola estándar de texto plano y no existía un mecanismo de correlación ni autenticación:

```javascript
// Evidencia del manejo de errores anterior en texto plano:
} catch (error) {
    console.error('Error:', error.message);
    res.status(500).json({ exito: false, error: error.message });
}
```

**Por qué no satisfacía las capacidades:**
1. Los registros eran **cadenas de texto plano**, requiriendo expresiones regulares complejas para extraer datos.
2. **Ausencia de Trazabilidad Distribuida**: No existía una forma de enlazar el inicio de una petición web con su resultado en el script de Python.
3. **No había contexto adicional implícito** (como la IP o un ID de correlación).

---

## 4. Evidencia del Refactoring Realizado
Se implementaron los siguientes cambios:

1. Se integró una base de datos **PostgreSQL en Docker** para manejar de forma segura usuarios, empleando **Bcrypt** para encriptar contraseñas.
2. Se reemplazaron todas las llamadas a la consola por métodos de `winston`, inyectando diccionarios de datos como metadatos.
3. **Implementación de Trace ID (`crypto.randomUUID()`)** para correlacionar los flujos completos.

**Evidencia de código actualizado (`backend/routes/auth.js`)**:
```javascript
// Validación en Escenario A
if (!passwordValida) {
    logger.warn('Intento de login fallido: Contraseña incorrecta', {
        traceId,
        ip: ipCliente,
        email_intentado: email,
        usuario_id: usuario.id,
        eventoSeguridad: 'ataque_fuerza_bruta_potencial'
    });
    return res.status(400).json({ exito: false, error: 'Credenciales inválidas.' });
}
```

**Evidencia de código actualizado (`backend/middlewares/authMiddleware.js`)**:
```javascript
// Validación en Escenario B
if (!token) {
    logger.warn('Intento de acceso denegado: Token no proporcionado', {
        traceId,
        ip: ipCliente,
        endpoint: req.originalUrl,
        eventoSeguridad: 'acceso_no_autorizado'
    });
    return res.status(401).json({ exito: false, error: 'Acceso denegado.' });
}
```

---

## 5. Decisiones Arquitecturales
1. **Desacoplamiento de la Configuración de Logging**: La instancia de Winston se definió en un módulo separado (`logger.js`). Esto permite que el nuevo módulo de `auth.js` y el middleware puedan importar la misma configuración sin duplicar código, cumpliendo el principio de Responsabilidad Única.
2. **Trazabilidad Distribuida (Trace ID)**: Se implementó un UUID único por cada request (`traceId`). Este valor se pasa desde el cliente (inicio de la petición HTTP) hasta el final del proceso hijo en Python, asegurando la correlación total de eventos.
3. **Transporte Dual (Pretty Print vs. JSON Raw)**: Se configuró Winston para escribir en consola usando un formato JSON "pretty" para mejorar la legibilidad humana durante el desarrollo de la Interfaz Web. Simultáneamente, guarda en un archivo persistente (`seguridad.log`) como **JSON puro de una sola línea**, que es el estándar exigido por las máquinas de monitoreo corporativas.
4. **Enriquecimiento del Contexto de Seguridad**: Inyectar variables fijas en el nivel base (`ip`, `traceId`, `eventoSeguridad`) asegura que cualquier agregador de logs (Elasticsearch, Datadog) asimile los eventos y filtre ataques matemáticamente.
