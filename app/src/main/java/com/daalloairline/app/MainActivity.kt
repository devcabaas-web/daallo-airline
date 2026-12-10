package com.daalloairline.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowForward
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.ConnectingAirports
import androidx.compose.material.icons.filled.FlightTakeoff
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.SwapHoriz
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch

private val Navy = Color(0xFF071B33)
private val RoyalBlue = Color(0xFF174B78)
private val Champagne = Color(0xFFC8A96B)
private val LightBackground = Color(0xFFF4F6F9)
private val Ink = Color(0xFF10243A)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { DaalloAirlineApp() }
    }
}

@Composable
fun DaalloAirlineApp() {
    var accessToken by remember { mutableStateOf<String?>(null) }
    val apiClient = remember(BuildConfig.API_BASE_URL, accessToken) {
        BuildConfig.API_BASE_URL.takeIf { it.isNotBlank() }?.let { DaalloApiClient(it) { accessToken } }
    }
    MaterialTheme {
        Surface(modifier = Modifier.fillMaxSize(), color = LightBackground) {
            FlightSearchScreen(apiClient, accessToken != null) { accessToken = it }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun FlightSearchScreen(apiClient: DaalloApiClient?, signedIn: Boolean, onAccessToken: (String?) -> Unit) {
    var origin by remember { mutableStateOf("") }
    var destination by remember { mutableStateOf("") }
    var departureDate by remember { mutableStateOf("") }
    var passengers by remember { mutableStateOf("1") }
    var message by remember { mutableStateOf<String?>(null) }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var flights by remember { mutableStateOf<List<FlightResult>>(emptyList()) }
    var availableSeats by remember { mutableStateOf<List<AvailableSeat>>(emptyList()) }
    var selectedFlight by remember { mutableStateOf<FlightResult?>(null) }
    var givenName by remember { mutableStateOf("") }
    var familyName by remember { mutableStateOf("") }
    var reservation by remember { mutableStateOf<ReservationResult?>(null) }
    var paymentIntent by remember { mutableStateOf<PaymentIntentResult?>(null) }
    val scope = rememberCoroutineScope()

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Column {
                        Text("DAALLO AIRLINE", fontWeight = FontWeight.Bold, letterSpacing = 1.2.sp)
                        Text("Passenger application", style = MaterialTheme.typography.labelSmall, color = Champagne)
                    }
                },
                navigationIcon = {
                    Icon(Icons.Default.FlightTakeoff, contentDescription = null, tint = Champagne)
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Navy, titleContentColor = Color.White)
            )
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 22.dp),
            verticalArrangement = Arrangement.spacedBy(18.dp)
        ) {
            HeroCard()

            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = Color.White),
                shape = RoundedCornerShape(22.dp)
            ) {
                Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(if (signedIn) "Signed in to DAALLO AIRLINE" else "Passenger account", color = Ink, fontWeight = FontWeight.Bold)
                    if (!signedIn) {
                        OutlinedTextField(email, { email = it }, modifier = Modifier.fillMaxWidth(), label = { Text("Email") }, singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email))
                        OutlinedTextField(password, { password = it }, modifier = Modifier.fillMaxWidth(), label = { Text("Password") }, singleLine = true, visualTransformation = PasswordVisualTransformation(), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password))
                        Button(
                            onClick = {
                                if (apiClient == null) message = "Set DAALLO_API_BASE_URL to connect the app to the airline backend."
                                else scope.launch {
                                    runCatching { apiClient.login(email.trim(), password) }
                                        .onSuccess { onAccessToken(it.accessToken); message = "Signed in as ${it.user?.displayName ?: email}." }
                                        .onFailure { message = "Sign-in failed: ${it.message ?: "backend request error"}" }
                                }
                            },
                            modifier = Modifier.fillMaxWidth(),
                            colors = ButtonDefaults.buttonColors(containerColor = RoyalBlue)
                        ) { Text("Sign in") }
                    } else {
                        OutlinedButton(onClick = { onAccessToken(null); message = "Signed out." }, modifier = Modifier.fillMaxWidth()) { Text("Sign out") }
                    }
                }
            }

            Text("Find your flight", style = MaterialTheme.typography.headlineSmall, color = Ink, fontWeight = FontWeight.Bold)
            Text(
                "Searches will use verified airline availability from the authorized DAALLO API.",
                style = MaterialTheme.typography.bodyMedium,
                color = Color(0xFF526273)
            )

            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = Color.White),
                elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
                shape = RoundedCornerShape(22.dp)
            ) {
                Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.ConnectingAirports, contentDescription = null, tint = RoyalBlue)
                        Spacer(Modifier.width(8.dp))
                        Text("Route and travel details", fontWeight = FontWeight.SemiBold, color = Ink)
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
                        AirportField("From", origin, { origin = it }, Modifier.weight(1f))
                        IconButton(onClick = { val old = origin; origin = destination; destination = old }) {
                            Icon(Icons.Default.SwapHoriz, contentDescription = "Swap airports", tint = RoyalBlue)
                        }
                        AirportField("To", destination, { destination = it }, Modifier.weight(1f))
                    }
                    OutlinedTextField(
                        value = departureDate,
                        onValueChange = { departureDate = it },
                        modifier = Modifier.fillMaxWidth(),
                        label = { Text("Departure date") },
                        placeholder = { Text("YYYY-MM-DD") },
                        leadingIcon = { Icon(Icons.Default.CalendarMonth, contentDescription = null) },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Text)
                    )
                    OutlinedTextField(
                        value = passengers,
                        onValueChange = { passengers = it.filter(Char::isDigit).take(2) },
                        modifier = Modifier.fillMaxWidth(),
                        label = { Text("Passengers") },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number)
                    )
                    Button(
                        onClick = {
                            if (apiClient == null) {
                                message = "Set DAALLO_API_BASE_URL to connect the app to the airline backend."
                            } else if (!signedIn) {
                                message = "Sign in before searching verified airline availability."
                            } else {
                                scope.launch {
                                    runCatching { apiClient.search(origin, destination) }
                                        .onSuccess { flights = it; message = "${it.size} verified flight result(s) received." }
                                        .onFailure { message = "Flight search failed: ${it.message ?: "backend request error"}" }
                                }
                            }
                        },
                        modifier = Modifier.fillMaxWidth().height(52.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = RoyalBlue),
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        Icon(Icons.Default.Search, contentDescription = null)
                        Spacer(Modifier.width(8.dp))
                        Text("Search verified flights", fontWeight = FontWeight.Bold)
                    }
                }
            }

            flights.forEach { flight ->
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(18.dp)
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                        Text(flight.flightNumber, color = Ink, fontWeight = FontWeight.Bold)
                        Text("${flight.originIata} → ${flight.destinationIata}", color = RoyalBlue, fontWeight = FontWeight.SemiBold)
                        Text("${flight.departureAt} · ${flight.status}", color = Color(0xFF526273), style = MaterialTheme.typography.bodySmall)
                        OutlinedButton(
                            onClick = {
                                selectedFlight = flight
                                scope.launch {
                                    runCatching { apiClient?.seats(flight.id) ?: emptyList() }
                                        .onSuccess { availableSeats = it; message = "${it.size} seats returned by the airline backend." }
                                        .onFailure { message = "Seat lookup failed: ${it.message ?: "backend request error"}" }
                                }
                            },
                            modifier = Modifier.fillMaxWidth()
                        ) { Text("View available seats") }
                        if (selectedFlight?.id == flight.id) {
                            OutlinedTextField(givenName, { givenName = it }, modifier = Modifier.fillMaxWidth(), label = { Text("Passenger first name") }, singleLine = true)
                            OutlinedTextField(familyName, { familyName = it }, modifier = Modifier.fillMaxWidth(), label = { Text("Passenger family name") }, singleLine = true)
                            availableSeats.forEach { seat ->
                                Button(
                                    onClick = {
                                        if (givenName.isBlank() || familyName.isBlank()) {
                                            message = "Enter the passenger name before selecting a seat."
                                        } else {
                                            scope.launch {
                                                runCatching {
                                                    apiClient?.reserve(CreateReservationRequest(flight.id, seat.cabinClass, listOf(ReservationPassenger(givenName.trim(), familyName.trim())), listOf(seat.seatNumber)))
                                                }.onSuccess { reservation = it; message = "Reservation ${it?.bookingReference ?: "created"} is pending payment." }
                                                    .onFailure { message = "Reservation failed: ${it.message ?: "backend request error"}" }
                                            }
                                        }
                                    },
                                    modifier = Modifier.fillMaxWidth(),
                                    colors = ButtonDefaults.buttonColors(containerColor = RoyalBlue)
                                ) { Text("Reserve seat ${seat.seatNumber}") }
                            }
                        }
                        reservation?.let { currentReservation ->
                            if (currentReservation.status == "pending") {
                                OutlinedButton(
                                    onClick = {
                                        scope.launch {
                                            runCatching { apiClient?.paymentIntent(currentReservation.id, "android-${currentReservation.id}") }
                                                .onSuccess { paymentIntent = it; message = "Payment intent ${it?.status ?: "pending"}; complete payment with the configured provider." }
                                                .onFailure { message = "Payment intent failed: ${it.message ?: "backend request error"}" }
                                        }
                                    },
                                    modifier = Modifier.fillMaxWidth()
                                ) { Text("Create payment intent") }
                            }
                            paymentIntent?.let { intent ->
                                Text("Payment ${intent.status}: ${intent.amount} ${intent.currency}", color = Ink)
                                OutlinedButton(
                                    onClick = {
                                        scope.launch {
                                            runCatching { apiClient?.tickets(currentReservation.id) }
                                                .onSuccess { message = "${it?.size ?: 0} issued ticket(s) found. A ticket appears only after provider capture." }
                                                .onFailure { message = "Ticket lookup failed: ${it.message ?: "backend request error"}" }
                                        }
                                    },
                                    modifier = Modifier.fillMaxWidth()
                                ) { Text("Refresh tickets") }
                            }
                        }
                    }
                }
            }

            message?.let { text ->
                Card(colors = CardDefaults.cardColors(containerColor = Color(0xFFFFF8E8)), shape = RoundedCornerShape(16.dp)) {
                    Row(modifier = Modifier.padding(16.dp), verticalAlignment = Alignment.Top) {
                        Icon(Icons.Default.Info, contentDescription = null, tint = Color(0xFF8B6B2E))
                        Spacer(Modifier.width(10.dp))
                        Text(text, color = Color(0xFF5C4A22), style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }

            Text("Built for verified travel operations", style = MaterialTheme.typography.titleMedium, color = Ink, fontWeight = FontWeight.SemiBold)
            FeatureRow("Secure account and session management")
            FeatureRow("Verified flight search and reservation APIs")
            FeatureRow("Digital ticketing and check-in modules")
            FeatureRow("Server-enforced roles for airline operations")
        }
    }
}

@Composable
private fun HeroCard() {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .background(Navy, RoundedCornerShape(24.dp))
    ) {
        Column {
            Image(
                painter = painterResource(id = R.drawable.daallo_airline_brand),
                contentDescription = "DAALLO AIRLINE aircraft and company branding",
                modifier = Modifier.fillMaxWidth(),
                contentScale = ContentScale.FillWidth
            )
            Column(
                modifier = Modifier.padding(22.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Text("TRAVEL WITH CONFIDENCE", color = Champagne, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold, letterSpacing = 1.5.sp)
                Text("Your journey starts here.", color = Color.White, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
                Text("A secure passenger experience for authorized DAALLO AIRLINE services.", color = Color(0xFFD6E1ED), style = MaterialTheme.typography.bodyMedium)
            }
        }
    }
}

@Composable
private fun AirportField(label: String, value: String, onValueChange: (String) -> Unit, modifier: Modifier) {
    OutlinedTextField(
        value = value,
        onValueChange = { onValueChange(it.uppercase().take(3)) },
        modifier = modifier,
        label = { Text(label) },
        placeholder = { Text("IATA") },
        singleLine = true,
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Text)
    )
}

@Composable
private fun FeatureRow(text: String) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Icon(Icons.Default.ArrowForward, contentDescription = null, tint = Champagne)
        Spacer(Modifier.width(8.dp))
        Text(text, color = Color(0xFF526273), style = MaterialTheme.typography.bodyMedium)
    }
}
