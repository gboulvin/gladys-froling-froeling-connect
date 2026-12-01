# Fröling (froeling-connect)

Supervise sus calderas de leña y pellets Fröling desde la nube Fröling Connect.

## Instalación

1. En Gladys, abra **Integraciones** y después la tienda de integraciones externas.
2. Busque **Fröling (froeling-connect)** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** e introduzca el usuario y la contraseña de su cuenta Fröling Connect (la de la aplicación Fröling Connect o de connect-web.froeling.com). Si lo desea, cambie el intervalo de actualización (300 s por defecto, mínimo un minuto). Guarde y haga clic en **Probar la conexión**: la integración indica cuántas calderas ha encontrado.

La integración usa únicamente la **nube** de Fröling (sin conexión local) y nunca escribe en su caldera: solo lee datos. Su contraseña se queda en Gladys y solo se envía a Fröling.

## Uso

En **Integraciones**, inicie una búsqueda: cada caldera de la cuenta se ofrece como dispositivo. Sus sensores se crean según lo que indica el portal de Fröling (temperaturas, horas de funcionamiento, potencia, estado de funcionamiento...) y se actualizan al intervalo elegido. Los valores con una unidad desconocida se ignoran. Añada los dispositivos a sus paneles y úselos en sus escenas.

## Escenas y paneles

**Disparadores**

- **Estado de la caldera modificado**: el estado indicado por Fröling ha cambiado (filtro por caldera). Variables: nombre, estado nuevo y anterior.
- **Aviso de la caldera**: Fröling ha enviado una nueva alarma, error, advertencia o información (filtros por caldera y tipo). Variables: nombre de la caldera, tipo, asunto, número del aviso.

Los avisos ya presentes al iniciar la integración no disparan nada.

**Acción**

- **Actualizar los datos de las calderas**: lee la nube de inmediato. Salidas: número de calderas encontradas, avisos sin leer.

**Widget**

- **Estado de la caldera**: temperaturas en directo, estado de cada caldera, avisos sin leer y un botón **Actualizar**.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-froling-froeling-connect/issues).
