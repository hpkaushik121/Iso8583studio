package `in`.aicortex.iso8583studio.data

import `in`.aicortex.iso8583studio.data.model.BitLength
import `in`.aicortex.iso8583studio.data.model.BitType
import `in`.aicortex.iso8583studio.data.model.CodeFormat
import `in`.aicortex.iso8583studio.data.model.EMVShowOption
import `in`.aicortex.iso8583studio.data.model.GatewayConfig
import `in`.aicortex.iso8583studio.data.model.GatewayType
import `in`.aicortex.iso8583studio.data.model.HttpInfo
import `in`.aicortex.iso8583studio.data.model.MessageLengthType
import `in`.aicortex.iso8583studio.data.model.ParsingFeature
import ai.cortex.core.IsoUtil
import `in`.aicortex.iso8583studio.domain.service.hostSimulatorService.PlaceholderProcessor
import `in`.aicortex.iso8583studio.domain.utils.Utils
import `in`.aicortex.iso8583studio.domain.utils.packWithFormat
import `in`.aicortex.iso8583studio.domain.utils.unpackFromFormat
import java.io.InputStream
import java.net.Socket
import java.nio.charset.Charset
import java.time.LocalDateTime
import java.time.temporal.ChronoUnit

/**
 * Kotlin implementation of Iso8583Data for handling ISO 8583 financial messages
 */
data class Iso8583Data(
    val config: GatewayConfig,
    val isFirst: Boolean = true,
    private var m_MessageType: String = "",
    protected var m_BitAttributes: Array<BitAttribute> = Array(MAX_BITS) { BitAttribute() },
    private var m_TPDU: TPDU = TPDU(),
    private var buffer: ByteArray = ByteArray(MAX_PACKAGE_SIZE),
    private var m_PackageSize: Int = 0,
    private var m_LastBitError: Int = 0,
    var messageLength: Int = 0,
    private var m_BitmapInAscii: Boolean = false,
    var hasHeader: Boolean = true,
    private var m_LengthInAsc: Boolean = false,
    var emvShowOptions: EMVShowOption = EMVShowOption.None

) : SimulatorData {


    companion object {
        const val MAX_PACKAGE_SIZE = 10024
        const val MAX_BITS = 128

        /** Size in bytes of one bitmap, primary or secondary. */
        private const val BITMAP_SIZE = 8

        val aboutUs: String = "Sourabh Kaushik, sk@iso8583.studio"
    }

    var lengthInAsc: Boolean
        get() = m_LengthInAsc
        set(value) {
            m_LengthInAsc = value
        }

    var bitmapInAscii: Boolean
        get() = m_BitmapInAscii
        set(value) {
            m_BitmapInAscii = value
        }


    /**
     * Access BitAttributes by bit number (1-128)
     */
    operator fun get(bitNumber: Int): BitAttribute? {
        if (bitNumber < 1 || bitNumber > MAX_BITS) return null
        return m_BitAttributes[bitNumber - 1]
    }

    /**
     * Set BitAttributes by bit number (1-128)
     */
    operator fun set(bitNumber: Int, value: BitAttribute?) {
        if (bitNumber < 1 || bitNumber > MAX_BITS || value == null) return

        val bitAttribute = m_BitAttributes[bitNumber - 1]
        if (value.data != null) {
            bitAttribute.data = value.data?.clone()
        }
        bitAttribute.length = value.length
        bitAttribute.lengthAttribute = value.lengthAttribute
        bitAttribute.maxLength = value.maxLength
        bitAttribute.typeAtribute = value.typeAtribute
    }

    /**
     * Default constructor
     */
    init {
        m_TPDU = if (isFirst) {
            config.fixedResponseHeaderSource?.let { TPDU(rawTPDU = it) } ?: TPDU()
        } else {
            config.fixedResponseHeaderDest?.let { TPDU(rawTPDU = it) } ?: TPDU()
        }
        m_BitAttributes =  BitTemplate.getBitAttributeArray(config.getBitTemplate(isFirst) ?: BitTemplate.getTemplate_Standard())
        hasHeader = if (isFirst) {
            !config.doNotUseHeaderSource
        } else {
            !config.doNotUseHeaderDest
        }
        bitmapInAscii = config.advanceOptions.parsingFeature == ParsingFeature.InASCII
        lengthInAsc = if (isFirst) {
            config.messageInAsciiSource
        } else {
            config.messageInAsciiDest
        }
    }

    /**
     * Constructor with bit template
     */
    constructor(
        template: Array<BitSpecific>,
        config: GatewayConfig,
        isFirst: Boolean
    ) : this(config, isFirst) {
        m_BitAttributes = BitTemplate.getBitAttributeArray(template)
    }

    /**
     * Constructor with bit template
     */
    constructor(template: Array<BitAttribute>, config: GatewayConfig, isFirst: Boolean) : this(
        config,
        isFirst
    ) {
        m_BitAttributes = template
    }

    var bitAttributes: Array<BitAttribute>
        get() = m_BitAttributes
        set(value) {
            m_BitAttributes = value
        }

    var tpduHeader: TPDU
        get() = m_TPDU
        set(value) {
            m_TPDU = value
        }

    /**
     * Pack a string value into a specified bit
     */
    fun packBit(bitNumber: Int, dataString: String) {
        val index = bitNumber - 1
        var value = dataString
        val isPlaceholder = PlaceholderProcessor.holdersList.contains(dataString)
        when (m_BitAttributes[index].typeAtribute) {
            BitType.AN -> {
                m_BitAttributes[index].length =
                    if (m_BitAttributes[index].lengthAttribute != BitLength.FIXED) {
                        value.length
                    } else {
                        if (!isPlaceholder) value = value.padStart(m_BitAttributes[index].maxLength, '0')
                        m_BitAttributes[index].maxLength
                    }
                m_BitAttributes[index].data =
                    if (isPlaceholder) IsoUtil.stringToAsc(value) else IsoUtil.stringToAN(value)
            }

            BitType.ANS -> {
                m_BitAttributes[index].length =
                    if (m_BitAttributes[index].lengthAttribute != BitLength.FIXED) {
                        value.length
                    } else {
                        if (!isPlaceholder) value = value.padStart(m_BitAttributes[index].maxLength, '0')
                        m_BitAttributes[index].maxLength
                    }
                m_BitAttributes[index].data = IsoUtil.stringToAsc(value)
            }

            BitType.BCD -> {
                m_BitAttributes[index].length =
                    if (m_BitAttributes[index].lengthAttribute != BitLength.FIXED) {
                        value.length
                    } else {
                        if (!isPlaceholder) value = value.padStart(m_BitAttributes[index].maxLength, '0')
                        m_BitAttributes[index].maxLength
                    }
                m_BitAttributes[index].data = if (isPlaceholder) {
                    IsoUtil.stringToAsc(value)
                } else {
                    IsoUtil.stringToBCD(value, (m_BitAttributes[index].length + 1) / 2)
                }
            }

            BitType.BINARY -> {
                m_BitAttributes[index].length =
                    if (m_BitAttributes[index].lengthAttribute != BitLength.FIXED) {
                        if (isPlaceholder) value.length else (value.length + 1) / 2
                    } else {
                        if (!isPlaceholder) value = value.padStart(m_BitAttributes[index].maxLength, '0')
                        m_BitAttributes[index].maxLength
                    }
                m_BitAttributes[index].data = if (isPlaceholder) {
                    IsoUtil.stringToAsc(value)
                } else {
                    IsoUtil.stringToBCD(value, m_BitAttributes[index].length)
                }
            }

            else -> {}
        }

        when (m_BitAttributes[index].lengthAttribute) {
            BitLength.LLVAR -> {
                if (m_BitAttributes[index].length > 99) {
                    throw Exception("Field ${index + 1}'s length > 99 !!")
                }
            }

            BitLength.LLLVAR -> {
                if (m_BitAttributes[index].length > 999) {
                    throw Exception("Field ${index + 1}'s length > 999 !!")
                }
            }

            else -> {}
        }

        m_BitAttributes[index].isSet = true
    }

    /**
     * Reset all bits
     */
    fun reset() {
        for (i in 0 until MAX_BITS) {
            m_BitAttributes[i].isSet = false
        }
    }

    /**
     * Pack bytes into a specified bit
     */
    fun packBit(bitNumber: Int, bytes: ByteArray) {
        val index = bitNumber - 1

        m_BitAttributes[index].data = bytes.clone()

        when (m_BitAttributes[index].typeAtribute) {
            BitType.AN, BitType.ANS -> m_BitAttributes[index].length = bytes.size
            BitType.BCD -> m_BitAttributes[index].length = bytes.size * 2
            BitType.BINARY -> m_BitAttributes[index].length = bytes.size
            else -> {}
        }

        m_BitAttributes[index].isSet = true
    }


    /**
     * Set a bit to active or inactive
     */
    fun bitSet(bitNumber: Int, isSet: Boolean) {
        if (bitNumber < 0 || bitNumber >= MAX_BITS) return
        m_BitAttributes[bitNumber].isSet = isSet
    }

    /**
     * Check if a bit is set
     */
    fun isBitSet(bitNumber: Int): Boolean {
        if (bitNumber < 0 || bitNumber >= MAX_BITS) return false
        return m_BitAttributes[bitNumber].isSet
    }

    var messageType: String
        get() = m_MessageType
        set(value) {
            m_MessageType = value
        }

    /**
     * Pack message with no length type
     */
    override fun pack(isHttpInfo: Boolean): ByteArray = packWithFormat(
        outputFormat = (if (isFirst) config.codeFormatSource else config.codeFormatDest)
            ?: CodeFormat.BYTE_ARRAY,
        messageLengthType = if (isFirst) config.messageLengthTypeSource else config.messageLengthTypeDest,
        mappingConfig = if (isFirst) config.formatMappingConfigSource else config.formatMappingConfigDest,
        isHttpInfo = isHttpInfo
    )

    /**
     * Pack message with specified length type
     */
    fun pack(lengthType: MessageLengthType): ByteArray {
        m_PackageSize = when (lengthType) {
            MessageLengthType.NONE -> 0
            MessageLengthType.STRING_4 -> 4
            else -> 2
        }

        if (hasHeader) {
            m_TPDU.pack().copyInto(buffer, m_PackageSize)
            m_PackageSize += 5
        }

        if (m_LengthInAsc) {
            // Format message type as string
            val msgTypeStr = m_MessageType.toString().padStart(4, '0')
            msgTypeStr.toByteArray(Charset.defaultCharset()).copyInto(buffer, m_PackageSize)
            m_PackageSize += 4
        } else {
            // Convert message type to BCD
            IsoUtil.stringToBCD(m_MessageType, 2).copyInto(buffer, m_PackageSize)
            m_PackageSize += 2
        }

        if (bitmapInAscii) {
            val bitmapStr = IsoUtil.bcdToString(createBitmap())
            bitmapStr.toByteArray(Charset.defaultCharset()).copyInto(buffer, m_PackageSize)
            m_PackageSize += 16
            bitmap = m_BitAttributes[0].data
            if (m_BitAttributes[0].isSet) {
                // Secondary bitmap exists
                val secondaryBitmapStr =
                    IsoUtil.bcdToString(m_BitAttributes[0].data ?: ByteArray(0))
                secondaryBitmapStr.toByteArray(Charset.defaultCharset())
                    .copyInto(buffer, m_PackageSize)
                m_PackageSize += 16
            }
        } else {
            bitmap = createBitmap()
            bitmap!!.copyInto(buffer, m_PackageSize)
            m_PackageSize += BITMAP_SIZE
            if (m_BitAttributes[0].isSet) {
                m_BitAttributes[0].data!!.copyInto(buffer, m_PackageSize)
                m_PackageSize += BITMAP_SIZE
            }
        }

        // Process each data field. Field 1 is the secondary bitmap, already written above.
        for (i in 1 until MAX_BITS) {
            if (m_BitAttributes[i].isSet) {
                // Process based on length attribute
                when (m_BitAttributes[i].lengthAttribute) {
                    BitLength.FIXED -> {
                        m_BitAttributes[i].data?.copyInto(buffer, m_PackageSize)
                    }

                    BitLength.LLVAR -> {
                        if (m_LengthInAsc) {
                            // ASCII representation of length
                            val lenStr = m_BitAttributes[i].length.toString().padStart(2, '0')
                            lenStr.toByteArray(Charset.defaultCharset())
                                .copyInto(buffer, m_PackageSize)
                            m_PackageSize += 2
                            m_BitAttributes[i].data?.copyInto(buffer, m_PackageSize)
                        } else {
                            // BCD representation of length
                            IsoUtil.binToBcd(m_BitAttributes[i].length, 1)
                                .copyInto(buffer, m_PackageSize)
                            m_PackageSize += 1
                            m_BitAttributes[i].data?.copyInto(buffer, m_PackageSize)
                        }
                    }

                    BitLength.LLLVAR -> {
                        if (m_LengthInAsc) {
                            // ASCII representation of length
                            val lenStr = m_BitAttributes[i].length.toString().padStart(3, '0')
                            lenStr.toByteArray(Charset.defaultCharset())
                                .copyInto(buffer, m_PackageSize)
                            m_PackageSize += 3
                            m_BitAttributes[i].data?.copyInto(buffer, m_PackageSize)
                        } else {
                            // BCD representation of length
                            IsoUtil.binToBcd(m_BitAttributes[i].length, 2)
                                .copyInto(buffer, m_PackageSize)
                            m_PackageSize += 2
                            m_BitAttributes[i].data?.copyInto(buffer, m_PackageSize)
                        }
                    }
                }

                // Update package size based on field type
                m_PackageSize += when (m_BitAttributes[i].typeAtribute) {
                    BitType.AN, BitType.ANS -> m_BitAttributes[i].length
                    BitType.BCD -> (m_BitAttributes[i].length + 1) / 2
                    BitType.BINARY -> m_BitAttributes[i].length
                    else -> 0
                }
            }
        }

        // Finalize the message based on length type
        return when (lengthType) {
            MessageLengthType.NONE -> {
                // Return the buffer directly
                buffer.copyOfRange(0, m_PackageSize)
            }

            MessageLengthType.STRING_4 -> {
                // Insert 4-character string length
                val lenStr = (m_PackageSize - 4).toString().padStart(4, '0')
                lenStr.toByteArray(Charset.defaultCharset()).copyInto(buffer, 0)
                buffer.copyOfRange(0, m_PackageSize)
            }

            else -> {
                // Insert binary length
                Utils.intToMessageLength(m_PackageSize - 2, lengthType).copyInto(buffer, 0)
                buffer.copyOfRange(0, m_PackageSize)
            }
        }
    }

    /**
     * Create the primary bitmap from the active bits.
     *
     * Field 1 is rebuilt as the secondary bitmap when any field above 64 is active, or when field 1
     * was itself activated. It is never taken from existing data, which may be stale or hold a
     * different length.
     */
    fun createBitmap(): ByteArray {
        val secondaryBitmap = bitmapOf(firstIndex = 64)
        if (m_BitAttributes[0].isSet || secondaryBitmap.any { it != 0.toByte() }) {
            setSecondaryBitmap(secondaryBitmap)
        }
        return bitmapOf(firstIndex = 0)
    }

    private fun bitmapOf(firstIndex: Int): ByteArray {
        val bits = ByteArray(BITMAP_SIZE)
        for (i in 0 until 64) {
            if (m_BitAttributes[firstIndex + i].isSet) {
                bits[i / 8] = (bits[i / 8].toInt() or (0x80 shr (i % 8))).toByte()
            }
        }
        return bits
    }

    /**
     * Field 1 is always eight binary bytes, whatever length the template gives it.
     */
    private fun setSecondaryBitmap(secondaryBitmap: ByteArray) {
        m_BitAttributes[0].apply {
            typeAtribute = BitType.BINARY
            lengthAttribute = BitLength.FIXED
            maxLength = BITMAP_SIZE
            length = BITMAP_SIZE
            data = secondaryBitmap
            isSet = true
        }
    }

    /**
     * Analyze bitmap to determine which bits are set
     */
    internal fun analyzeBitmap(array: ByteArray) {
        // Process primary bitmap (first 8 bytes)
        val primaryBytes = array.copyOfRange(0, 8)
        for (i in 0 until 64) {
            val byteIndex = i / 8
            val bitIndex = 7 - (i % 8)  // Bits are ordered from most to least significant
            val bitValue = (primaryBytes[byteIndex].toInt() and (1 shl bitIndex)) != 0
            m_BitAttributes[i].isSet = bitValue
        }

        // Process secondary bitmap if present (next 8 bytes)
        if (array.size >= 16) {
            val secondaryBytes = array.copyOfRange(8, 16)
            for (i in 0 until 64) {
                val byteIndex = i / 8
                val bitIndex = 7 - (i % 8)
                val bitValue = (secondaryBytes[byteIndex].toInt() and (1 shl bitIndex)) != 0
                m_BitAttributes[i + 64].isSet = bitValue
            }
        } else {
            for (i in 64 until MAX_BITS) {
                m_BitAttributes[i].isSet = false
            }
        }
    }

    /**
     * Get raw message from buffer
     */
    override var rawMessage: ByteArray = byteArrayOf()
    var bitmap: ByteArray? = byteArrayOf()
    var otherKAttributes: MutableMap<String?,String?> = mutableMapOf()
    var httpInfo: HttpInfo? = null

    /**
     * Unpack ISO 8583 message
     */
    override fun unpack(input: ByteArray) = unpackFromFormat(
        inputData = input,
        inputFormat = config.codeFormatSource ?: CodeFormat.BYTE_ARRAY,
        mappingConfig = config.getFormatMappingConfig(isFirst)
    )

    /**
     * Wait for data from a stream (with timeout)
     */
    private fun waitForData(stream: InputStream, timeout: Int) {
        if (stream !is Socket) return

        val socket = stream
        val startTime = LocalDateTime.now()

        while (socket.inputStream.available() == 0) {
            Thread.sleep(20)

            if (ChronoUnit.SECONDS.between(startTime, LocalDateTime.now()) >= timeout) {
                return
            }
        }
    }

    /**
     * Generate log format of the message
     */
    override fun logFormat(): String = logFormat(MAX_BITS)

    /**
     * Generate log format up to specified bit
     */
    fun logFormat(endBits: Int): String {
        val sb = StringBuilder()
        when (config.getFormatMappingConfig(isFirst).formatType){
            CodeFormat.HEX,
            CodeFormat.BYTE_ARRAY-> prepareLogFormatByteArray(sb,endBits)
            CodeFormat.XML,
            CodeFormat.JSON,
            CodeFormat.PLAIN_TEXT-> prepareLogFormatString(sb, endBits)
        }


        return sb.toString()
    }

    private fun prepareLogFormatString(builder: StringBuilder, endBits: Int) {
        if (httpInfo !=null && httpInfo?.method == null){
            if (httpInfo?.version != null) {
                builder.append(httpInfo?.version ?: "HTTP/1.1")
            }
            builder.append(" 200 OK${"\r\n"}")
            httpInfo?.headers?.forEach {
                builder.append("${it.key}: ${it.value}${"\r\n"}")
            }
            builder.append("Content-Length: ${rawMessage.size}${"\r\n"}")
            builder.append("Connection: close${"\r\n"}${"\r\n"}")

        }
        val message = String(rawMessage)
        val splitByN = message.split("\n")
        splitByN.forEach {
            if (it.isNotBlank() && !it.contains("HTTP_INFO_STUDIO")) {
                builder.append(it.trim()).append("\r\n")
            }
        }
    }

    private fun prepareLogFormatByteArray(sb: StringBuilder, endBits: Int) {
        sb.append("Message Type = $m_MessageType\r\n")
        if (hasHeader) {
            sb.append("TPDU Header = ${IsoUtil.bcdToString(tpduHeader.rawTPDU)}\r\n")
        }

        for (i in 0 until endBits) {
            if (m_BitAttributes[i].isSet) {
                sb.append("Field ")
                sb.append(i + 1)
                sb.append(" = \"")
                sb.append(m_BitAttributes[i].toString())
                sb.append("\"\r\n")

                // Handle EMV fields if needed
                if ((i == 54 || i == 55) && emvShowOptions != EMVShowOption.None) {
                    m_BitAttributes[i].data?.let {
                        sb.append(
                            EMVAnalyzer.getFullDescription(
                                it, emvShowOptions
                            )
                        )
                    }
                }
            }
        }
    }

    fun getValue(index: Int): String? {
        val bitAttribute = bitAttributes[index]
        return try {
            bitAttribute.getValue()
        } catch (e: Exception) {
            ""
        }
    }

    /**
     * Get the last bit that had an error during processing
     */
    val lastBitError: Int
        get() = m_LastBitError

    override fun equals(other: Any?): Boolean {
        if (this === other) return true
        if (javaClass != other?.javaClass) return false

        other as Iso8583Data

        if (m_PackageSize != other.m_PackageSize) return false
        if (m_LastBitError != other.m_LastBitError) return false
        if (messageLength != other.messageLength) return false
        if (m_BitmapInAscii != other.m_BitmapInAscii) return false
        if (hasHeader != other.hasHeader) return false
        if (m_LengthInAsc != other.m_LengthInAsc) return false
        if (config != other.config) return false
        if (m_MessageType != other.m_MessageType) return false
        if (!m_BitAttributes.contentEquals(other.m_BitAttributes)) return false
        if (m_TPDU != other.m_TPDU) return false
        if (!buffer.contentEquals(other.buffer)) return false
        if (emvShowOptions != other.emvShowOptions) return false
        if (lengthInAsc != other.lengthInAsc) return false
        if (bitmapInAscii != other.bitmapInAscii) return false
        if (lastBitError != other.lastBitError) return false
        if (!bitAttributes.contentEquals(other.bitAttributes)) return false
        if (tpduHeader != other.tpduHeader) return false
        if (messageType != other.messageType) return false
        if (!rawMessage.contentEquals(other.rawMessage)) return false
        if (!bitmap.contentEquals(other.bitmap)) return false
        if (otherKAttributes != other.otherKAttributes) return false

        return true
    }

    override fun hashCode(): Int {
        var result = m_PackageSize
        result = 31 * result + m_LastBitError
        result = 31 * result + messageLength
        result = 31 * result + m_BitmapInAscii.hashCode()
        result = 31 * result + hasHeader.hashCode()
        result = 31 * result + m_LengthInAsc.hashCode()
        result = 31 * result + config.hashCode()
        result = 31 * result + m_MessageType.hashCode()
        result = 31 * result + m_BitAttributes.contentHashCode()
        result = 31 * result + m_TPDU.hashCode()
        result = 31 * result + buffer.contentHashCode()
        result = 31 * result + emvShowOptions.hashCode()
        result = 31 * result + lengthInAsc.hashCode()
        result = 31 * result + bitmapInAscii.hashCode()
        result = 31 * result + lastBitError
        result = 31 * result + bitAttributes.contentHashCode()
        result = 31 * result + tpduHeader.hashCode()
        result = 31 * result + messageType.hashCode()
        result = 31 * result + rawMessage.contentHashCode()
        result = 31 * result + bitmap.contentHashCode()
        result = 31 * result + otherKAttributes.hashCode()
        return result
    }

    fun unpackByteArray(input: ByteArray) {
        val from = if (config.gatewayType == GatewayType.SERVER) {
            config.messageLengthTypeSource.value
        } else if (config.gatewayType == GatewayType.CLIENT) {
            config.messageLengthTypeDest.value
        } else if (isFirst) {
            config.messageLengthTypeSource.value
        } else {
            config.messageLengthTypeDest.value
        }

        messageLength = input.size
        var position = from
        input.copyInto(buffer, 0, 0, messageLength)


        // Process header if present
        if (hasHeader) {
            val headerBytes = ByteArray(5)
            buffer.copyInto(headerBytes, 0, position, position + 5)
            position += 5
            m_TPDU.unPack(headerBytes)
        }

        // Extract message type
        if (m_LengthInAsc) {
            // ASCII format
            val msgTypeStr = buffer.copyOfRange(position, position + 4)
                .toString(Charset.defaultCharset())
            m_MessageType = msgTypeStr
            position += 4
        } else {
            // BCD format
            val msgTypeBytes = ByteArray(2)
            buffer.copyInto(msgTypeBytes, 0, position, position + 2)
            m_MessageType = IsoUtil.bcdToBin(msgTypeBytes).toString()
            position += 2
        }

        // Process bitmap
        if (bitmapInAscii) {
            // ASCII bitmap format
            val bitmapBytes = ByteArray(16)

            // Convert ASCII bitmap to BCD
            val asciiPrimaryBitmap = String(input, position, 16, Charset.defaultCharset())
            IsoUtil.stringToBCD(asciiPrimaryBitmap, 8).copyInto(bitmapBytes, 0)

            // Check if secondary bitmap exists (bit 1 is set)
            if ((bitmapBytes[0].toInt() and 0x80) > 0) {
                val asciiSecondaryBitmap =
                    String(input, position + 16, 16, Charset.defaultCharset())
                IsoUtil.stringToBCD(asciiSecondaryBitmap, 8).copyInto(bitmapBytes, 8)
            }
            bitmap = bitmapBytes
            analyzeBitmap(bitmapBytes)
            position += if (m_BitAttributes[0].isSet) 32 else 16
        } else {
            // Binary bitmap format. Bit 1 of the message says whether a secondary bitmap follows.
            // A template length of 16 for field 1 is an override for hosts that always send
            // 16 bytes, even with bit 1 off.
            val hasSecondary = (input[position].toInt() and 0x80) != 0
            val alwaysSecondary =
                config.getBitTemplate(isFirst)?.getOrNull(0)?.maxLength == 2 * BITMAP_SIZE
            val len = if (hasSecondary || alwaysSecondary) 2 * BITMAP_SIZE else BITMAP_SIZE
            bitmap = Utils.getBytesFromBytes(input, position, len)
            analyzeBitmap(bitmap!!)
            position += len
        }

        if (m_BitAttributes[0].isSet) {
            setSecondaryBitmap(bitmap!!.copyOfRange(BITMAP_SIZE, 2 * BITMAP_SIZE))
        }

        // Process data fields. Field 1 is the secondary bitmap, already read above.
        for (i in 1 until MAX_BITS) {
            if (m_BitAttributes[i].isSet) {
                m_LastBitError = i

                // Determine field length
                when (m_BitAttributes[i].lengthAttribute) {
                    BitLength.FIXED -> {
                        m_BitAttributes[i].length = m_BitAttributes[i].maxLength
                    }

                    BitLength.LLVAR -> {
                        if (m_LengthInAsc) {
                            // Length in ASCII format (2 characters)
                            val lenStr = String(buffer, position, 2, Charset.defaultCharset())
                            m_BitAttributes[i].length = lenStr.toIntOrNull() ?: 0
                            position += 2
                        } else {
                            // Length in BCD format (1 byte)
                            val lenByte = ByteArray(1)
                            buffer.copyInto(lenByte, 0, position, position + 1)
                            m_BitAttributes[i].length = IsoUtil.bcdToBin(lenByte)
                            position += 1
                        }
                    }

                    BitLength.LLLVAR -> {
                        if (m_LengthInAsc) {
                            // Length in ASCII format (3 characters)
                            val lenStr = String(buffer, position, 3, Charset.defaultCharset())
                            m_BitAttributes[i].length = lenStr.toIntOrNull() ?: 0
                            position += 3
                        } else {
                            // Length in BCD format (2 bytes)
                            val lenBytes = ByteArray(2)
                            buffer.copyInto(lenBytes, 0, position, position + 2)
                            m_BitAttributes[i].length = IsoUtil.bcdToBin(lenBytes)
                            position += 2
                        }
                    }
                }

                // Extract field data based on type
                when (m_BitAttributes[i].typeAtribute) {

                    BitType.AN, BitType.ANS -> {
                        // ASCII/EBCDIC character data
                        m_BitAttributes[i].data = ByteArray(m_BitAttributes[i].length)
                        buffer.copyInto(
                            m_BitAttributes[i].data!!,
                            0,
                            position,
                            position + m_BitAttributes[i].length
                        )
                        position += m_BitAttributes[i].length
                    }

                    BitType.BCD -> {
                        // BCD numeric data
                        val dataLength = (m_BitAttributes[i].length + 1) / 2
                        m_BitAttributes[i].data = ByteArray(dataLength)
                        buffer.copyInto(
                            m_BitAttributes[i].data!!,
                            0,
                            position,
                            position + dataLength
                        )
                        position += dataLength
                    }

                    BitType.BINARY -> {
                        // Binary data
                        m_BitAttributes[i].data = ByteArray(m_BitAttributes[i].length)
                        buffer.copyInto(
                            m_BitAttributes[i].data!!,
                            0,
                            position,
                            position + m_BitAttributes[i].length
                        )
                        position += m_BitAttributes[i].length
                    }

                    else -> {}
                }
            }
        }
    }
}

fun BitAttribute.updateBit(dataString: String,len: Int? = null) {

    var value = dataString
    when (typeAtribute) {
        BitType.AN, BitType.ANS -> {
            length = if (lengthAttribute != BitLength.FIXED) {
                len ?: value.length
            } else {
                if (!PlaceholderProcessor.holdersList.contains(dataString)) {
                    value = value.padStart(maxLength, '0')
                }
                maxLength
            }
            data = IsoUtil.stringToAsc(value)
        }

        BitType.BCD -> {
            length = if (lengthAttribute != BitLength.FIXED) {
                len ?: value.length
            } else {
                if (!PlaceholderProcessor.holdersList.contains(dataString)) {
                    value = value.padStart(maxLength, '0')
                }
                maxLength
            }
            data = if (!PlaceholderProcessor.holdersList.contains(dataString)) {
                IsoUtil.stringToBCD(value, (length + 1) / 2)
            } else {
                IsoUtil.stringToAsc(value)
            }
        }

        BitType.BINARY -> {
            length = if (lengthAttribute != BitLength.FIXED) {
                (( len ?: value.length) + 1) / 2
            } else {
                if (!PlaceholderProcessor.holdersList.contains(dataString)) {
                    value = value.padStart(maxLength, '0')
                }
                maxLength
            }
            data = if (!PlaceholderProcessor.holdersList.contains(dataString)) {
                IsoUtil.stringToBCD(value, length)
            } else {
                IsoUtil.stringToAsc(value)
            }
        }

        else -> {}
    }

    when (lengthAttribute) {
        BitLength.LLVAR -> {
            if (length > 99) {
                throw Exception("Field's length > 99 !!")
            }
        }

        BitLength.LLLVAR -> {
            if (length > 999) {
                throw Exception("Field's length > 999 !!")
            }
        }

        else -> {}
    }

    isSet = true
}


fun BitAttribute.getValue(): String? {

    return when (typeAtribute) {
        BitType.AN, BitType.ANS -> {
            var data = IsoUtil.ascToString(data ?: byteArrayOf())
            if (!PlaceholderProcessor.holdersList.contains(data) && lengthAttribute == BitLength.FIXED) {
                data = data.padStart(maxLength, '0')
            }
            data
        }

        BitType.BCD,
        BitType.BINARY -> {
            var dataField = IsoUtil.ascToString(data ?: byteArrayOf())
            if (!PlaceholderProcessor.holdersList.contains(dataField)) {
                dataField = IsoUtil.bcdToString(data ?: byteArrayOf())
                if(lengthAttribute == BitLength.FIXED){
                    // BCD with an odd maxLength is packed into ceil(n/2) bytes,
                    // adding a leading pad nibble. Strip that nibble on display
                    // so the value reflects the declared field length.
                    // BINARY maxLength is in bytes, so its hex form is twice as long.
                    val expectedLen =
                        if (typeAtribute == BitType.BINARY) maxLength * 2 else maxLength
                    dataField = if (dataField.length > expectedLen) {
                        dataField.substring(dataField.length - expectedLen)
                    } else {
                        dataField.padStart(expectedLen, '0')
                    }
                }
            }
            dataField
        }

        else -> {
            null
        }
    }
}

fun convertToDest(iso8583Data: Iso8583Data?): Iso8583Data? {
    val second = Iso8583Data(
        config = iso8583Data!!.config,
        isFirst = false,
        m_MessageType = iso8583Data.messageType,
    )
    iso8583Data.bitAttributes.forEachIndexed { i, bit ->
        if (bit.isSet == true && bit.data?.isNotEmpty() == true) {
            second.packBit(i + 1, bit.getValue() ?: "")
        }
    }
    return second
}

