package com.daalloairline.app

import kotlinx.serialization.Serializable
import okhttp3.MediaType.Companion.toMediaType
import retrofit2.Retrofit
import retrofit2.converter.kotlinx.serialization.asConverterFactory
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.Query

@Serializable
data class AuthRequest(val email: String, val password: String, val displayName: String? = null)

@Serializable
data class AuthResponse(val accessToken: String, val refreshToken: String? = null, val user: ApiUser? = null)

@Serializable
data class ApiUser(val id: String, val email: String, val displayName: String, val roles: List<String> = emptyList())

@Serializable
data class FlightResult(
    val id: String,
    val flightNumber: String,
    val originIata: String,
    val destinationIata: String,
    val departureAt: String,
    val arrivalAt: String,
    val status: String
)

@Serializable
data class ReservationPassenger(val givenName: String, val familyName: String)

@Serializable
data class CreateReservationRequest(
    val flightId: String,
    val cabinClass: String,
    val passengers: List<ReservationPassenger>,
    val seatNumbers: List<String>
)

@Serializable
data class ReservationResult(
    val id: String,
    val bookingReference: String,
    val status: String,
    val amount: String? = null,
    val currency: String? = null,
    val seats: List<String> = emptyList()
)

@Serializable
data class AvailableSeat(val seatNumber: String, val cabinClass: String)

@Serializable
data class PaymentIntentRequest(val provider: String)

@Serializable
data class PaymentIntentResult(
    val id: String,
    val status: String,
    val amount: String,
    val currency: String
)

@Serializable
data class TicketResult(val id: String, val ticketNumber: String, val issuedAt: String? = null)

interface DaalloApi {
    @POST("auth/register")
    suspend fun register(@Body request: AuthRequest): AuthResponse

    @POST("auth/login")
    suspend fun login(@Body request: AuthRequest): AuthResponse

    @GET("flights")
    suspend fun searchFlights(@Query("originIata") origin: String, @Query("destinationIata") destination: String): List<FlightResult>

    @GET("flights/{flightId}/seats")
    suspend fun availableSeats(@retrofit2.http.Path("flightId") flightId: String): List<AvailableSeat>

    @POST("reservations")
    suspend fun createReservation(@Body request: CreateReservationRequest): ReservationResult

    @POST("reservations/{reservationId}/payments")
    suspend fun createPaymentIntent(@retrofit2.http.Path("reservationId") reservationId: String, @retrofit2.http.Header("Idempotency-Key") key: String, @Body request: PaymentIntentRequest): PaymentIntentResult

    @GET("reservations/{reservationId}/tickets")
    suspend fun tickets(@retrofit2.http.Path("reservationId") reservationId: String): List<TicketResult>
}

class DaalloApiClient(private val baseUrl: String, private val tokenProvider: () -> String?) {
    private val api: DaalloApi by lazy {
        Retrofit.Builder()
            .baseUrl(baseUrl.trimEnd('/') + "/")
            .addConverterFactory(kotlinx.serialization.json.Json { ignoreUnknownKeys = true }.asConverterFactory("application/json".toMediaType()))
            .client(okhttp3.OkHttpClient.Builder().addInterceptor { chain ->
                val request = chain.request().newBuilder()
                tokenProvider()?.let { request.addHeader("Authorization", "Bearer $it") }
                chain.proceed(request.build())
            }.build())
            .build()
            .create(DaalloApi::class.java)
    }

    suspend fun register(email: String, password: String, displayName: String) = api.register(AuthRequest(email, password, displayName))
    suspend fun login(email: String, password: String) = api.login(AuthRequest(email, password))
    suspend fun search(origin: String, destination: String) = api.searchFlights(origin, destination)
    suspend fun seats(flightId: String) = api.availableSeats(flightId)
    suspend fun reserve(request: CreateReservationRequest) = api.createReservation(request)
    suspend fun paymentIntent(reservationId: String, idempotencyKey: String) = api.createPaymentIntent(reservationId, idempotencyKey, PaymentIntentRequest("external-provider"))
    suspend fun tickets(reservationId: String) = api.tickets(reservationId)
}
