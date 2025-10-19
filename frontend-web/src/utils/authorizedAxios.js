import axios from 'axios'
import { toast } from 'react-toastify'
import { handleLogOutAPI, RefreshTokenAPI } from '~/apis'

// Khởi tạo một đối tượng Axios (AuthorizedAxiosInstance) mục đích để customer và cấu hình chung cho dự án
let authorizedAxiosInstance = axios.create({
  //
})

// Thời gian chờ tối đa của 1 request: để 10 phút
authorizedAxiosInstance.defaults.timeout = 1000 * 60 * 10

// withCredentials: true cho phép axios tự động gửi cookie trong mỗi request lên BE (phục vụ trường hợp nếu
// chúng ta lưu JWT tokens (refresh & access) vào trong httpOnly Cookie của trình duyệt)
authorizedAxiosInstance.defaults.withCredentials = true

// Cầu hình Interceptors bộ đánh chặn vào giữ mọi request & response

// Add a request interceptor: Can thiệp vào giữa những cái request API
authorizedAxiosInstance.interceptors.request.use((config) => {
  // Lấy accessToken từ localstorage và đính kèm vào header.
  const accessToken = localStorage.getItem('accessToken')
  if (accessToken) {
    // Cần thêm "Bearer " vì chúng ta nên tuân thủ theo tiêu chuẩn OAuth 2.0 trong việc xác định loại token đang sử dụng
  // Bearer là định nghĩa loại token dành cho việc xác thực và ủy quyền, tham khảo các loại token khác như:
  // Basic token, Digest token, OAuth token, ...vv

    config.headers.Authorization = `Bearer ${accessToken}`
  }
  return config
}, (error) => {
  // Do something with request error
  return Promise.reject(error)
}
)
// Khởi tạo một cái promise cho việc gọi api refresh_token
// Mục đích tạo Promise này để khi nhận yêu cầu refreshToken đầu tiên thì hold lại việc gọi API refresh_token
// cho tới khi xong thì mới retry lại những api bị lỗi trước đó thay vì cứ thể gọi lại refreshTokenAPI liên tục với mỗi request lỗi.
let refreshTokenPromise = null

// Add a response interceptor: Can thiệp vào giữa những cái response trả về
authorizedAxiosInstance.interceptors.response.use((response) => {
  // Any status code that lie within the range of 2xx cause this function to trigger
  // Do something with response data
  return response
}, (error) => {
  // Any status codes that falls outside the range of 2xx cause this function to trigger
  // Do something with response error

  // Khu vực quan trọng: Xử lý RefreshToken tự động
  // Nếu như nhận lỗi 401 từ BE thì logout luôn
  if (error.response?.status === 401) {
    handleLogOutAPI().then(() => {

      // Điều hướng tới trang login
      location.href = '/login'
    })
  }

  // Nếu như nhận mã 410 từ BE, thì sẽ gọi api refreshToken để làm mới lại acessToken
  // Đầu tiên phải lấy được các request API đang bị lỗi thông qua error.cofig
  const originalRequest = error.config
  if (error.response?.status === 410 && originalRequest) {
    if (!refreshTokenPromise) {
      // Lấy refreshToken từ localStorage (cho trường hợp lưu ở localStorage)
      const refreshToken = localStorage.getItem('refreshToken')
      // Gọi API refreshToken
      refreshTokenPromise = RefreshTokenAPI(refreshToken)
        .then((res) => {

          // Lấy và gán lại accessToken vào LocalStorage
          const { accessToken } = res.data
          localStorage.setItem('accessToken', accessToken)
          authorizedAxiosInstance.defaults.headers.Authorization = `Bearer ${accessToken}`

          // Đồng thời lưu ý là accessToken cũng đã được update lại ở cookie rồi nhé

        })
        .catch((_err) => {
          // Nếu nhận bất cứ lỗi nào từ refreshToken thì gọi Logout luôn
          handleLogOutAPI().then(() => {
            // Điều hướng tới trang login
            location.href = '/login'
          })
          return Promise.reject(_err)
        })
        .finally(() => {
          // Dù API refreshToken có thành công hay lỗi thì vẫn luôn gán lại refreshTokenPromise = null như ban đầu
          refreshTokenPromise = null
        })
    }

    return refreshTokenPromise.then(() => {
      // Bước cuối cùng-Quan trọng: return lại axios instance của chúng ta kết hợp cái originalConfig để gọi lại những api ban đầu bị lỗi
      return authorizedAxiosInstance(originalRequest)
    })
  }


  // Xử lý tập trung phần hiển thị thông báo lỗi trả về từ mọi API ở đây (viết code một lần: Clean Code)
  // console.log error ra là sẽ thấy cấu trúc data đã tới message lỗi như dưới đây
  // Dùng toastify để hiển thị bất kỳ mã lỗi lên màn hình - Ngoại trừ mã 410 - GONE phục vụ việc tự động refresh lại token.
  if (error.response?.status !== 410) {
    toast.error(error.response?.data?.message || error?.message)
  }
  return Promise.reject(error)
})


export default authorizedAxiosInstance